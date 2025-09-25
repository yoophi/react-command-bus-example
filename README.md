react app 에서 상위 컴포넌트 또는 전역 store 에서 하위 컴포넌트에게 명령을 전달하고 실행하도록 하려고 해. 어떻게 구성하면 좋을까?

사용자의 ui 동작 없이, event 만 전달하는 방식으로 실행하고 싶어

⸻

1) Context 기반 “Command Bus” (가볍고 타입세이프, 권장)

전역 Context에 publish/subscribe 인터페이스를 두고, 하위 컴포넌트는 특정 타입의 명령을 구독해 실행합니다. 상태 변경 없이 “한 번 흘러가는 이벤트”를 다루기 좋아요.

// command-bus.tsx
import React, {createContext, useContext, useEffect, useMemo, useRef} from "react";

type CommandMap = {
  REFRESH_DATA: { source?: string };
  OPEN_MODAL: { id: string };
  PLAY_SOUND: { volume?: number };
};
type CommandType = keyof CommandMap;
type Command<T extends CommandType = CommandType> = { type: T; payload: CommandMap[T]; id?: string };

type Subscriber = <T extends CommandType>(cmd: Command<T>) => void;
type Bus = {
  publish: <T extends CommandType>(type: T, payload: CommandMap[T]) => void;
  subscribe: (fn: Subscriber) => () => void;
};

const CommandBusCtx = createContext<Bus | null>(null);

export const CommandBusProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const subsRef = useRef(new Set<Subscriber>());
  const bus = useMemo<Bus>(() => ({
    publish: (type, payload) => subsRef.current.forEach(fn => fn({ type, payload, id: crypto.randomUUID() })),
    subscribe: (fn) => {
      subsRef.current.add(fn);
      return () => subsRef.current.delete(fn);
    }
  }), []);
  return <CommandBusCtx.Provider value={bus}>{children}</CommandBusCtx.Provider>;
};

export const usePublishCommand = () => {
  const bus = useContext(CommandBusCtx);
  if (!bus) throw new Error("usePublishCommand must be used within CommandBusProvider");
  return bus.publish;
};

// 하위에서 특정 타입만 구독
export const useCommand = <T extends CommandType>(type: T, handler: (p: CommandMap[T]) => void) => {
  const bus = useContext(CommandBusCtx);
  useEffect(() => {
    if (!bus) return;
    return bus.subscribe(cmd => {
      if (cmd.type === type) handler(cmd.payload as any);
    });
  }, [bus, type, handler]);
};

사용법:

// 상위(또는 전역)에서 명령 발행
const Parent = () => {
  const publish = usePublishCommand();
  // 어떤 트리거(타이머, 소켓, 비동기 완료 등)에서 호출
  useEffect(() => {
    const t = setInterval(() => publish("REFRESH_DATA", { source: "cron" }), 10_000);
    return () => clearInterval(t);
  }, [publish]);

  return <ChildA />;
};

// 하위에서 명령 처리
const ChildA = () => {
  useCommand("REFRESH_DATA", async ({ source }) => {
    // 필요한 작업 수행
    // await refetch();
    console.log("refresh by", source);
  });
  useCommand("OPEN_MODAL", ({ id }) => {
    // setOpenModal(id);
  });
  return null;
};

// 루트
export default function App() {
  return (
    <CommandBusProvider>
      <Parent />
    </CommandBusProvider>
  );
}

장점
	•	prop drilling 없음, 트리 어디서나 발행/구독
	•	“한 번성 이벤트”에 최적화(상태 동기화 부담 X)
	•	타입 맵으로 이벤트 스키마 명확

팁
	•	일회성/중복 방지가 필요하면 id와 seen Set으로 디듀프
	•	버퍼링/리플레이가 필요하면 최근 N개 큐를 두고 subscribe 시 재전달 구현

⸻

2) 전역 Store(예: Zustand/Redux)에 “command queue” 두기

상태 관리기를 쓰고 있다면 큐를 상태로 두고, 발행 시 push, 하위는 구독 후 소비하고 pop 하는 방식입니다. “딱 한 번 처리” 보장이 필요할 때 유용합니다.

// zustand 예시
import { create } from "zustand";

type Command =
  | { type: "REFRESH_DATA"; payload: { source?: string } }
  | { type: "OPEN_MODAL"; payload: { id: string } };

type Store = {
  queue: Command[];
  publish: (cmd: Command) => void;
  consume: () => Command | undefined; // 1개씩 소비
};

export const useCmdStore = create<Store>((set, get) => ({
  queue: [],
  publish: (cmd) => set(s => ({ queue: [...s.queue, cmd] })),
  consume: () => {
    const [head, ...rest] = get().queue;
    set({ queue: rest });
    return head;
  }
}));

하위에서 소비:

const Child = () => {
  const consume = useCmdStore(s => s.consume);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      let cmd;
      while ((cmd = consume())) {
        if (cmd.type === "REFRESH_DATA") { /* ... */ }
        if (cmd.type === "OPEN_MODAL") { /* ... */ }
      }
      raf = requestAnimationFrame(loop); // 가벼운 폴링
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [consume]);
  return null;
};

장점
	•	“정확히 한 번 처리(exactly-once-ish)”에 가까운 모델
	•	devtools/타임트래블과 궁합

주의
	•	폴링 대신 subscribeWithSelector로 푸시 알림 최적화 가능
	•	큐가 길어지지 않도록 백프레셔/타임아웃 설정

⸻

3) 특정 하위 컴포넌트만 직접 제어: ref + useImperativeHandle

정해진 단일(혹은 소수) 대상을 상위가 직접 “명령형”으로 부를 때 적합.

// Child.tsx
import { forwardRef, useImperativeHandle } from "react";

export type ChildHandle = { play: () => void; stop: () => void };

export const Player = forwardRef<ChildHandle>((_, ref) => {
  useImperativeHandle(ref, () => ({
    play: () => { /* ... */ },
    stop: () => { /* ... */ }
  }));
  return null;
});

// Parent.tsx
const Parent = () => {
  const ref = useRef<ChildHandle>(null);
  useEffect(() => {
    ref.current?.play(); // 사용자 조작 없이 실행
  }, []);
  return <Player ref={ref} />;
};

장점
	•	가장 단순/직관, 타이핑 쉬움
단점
	•	컴포넌트 간 결합도 ↑, 브로드캐스트 불가

⸻

4) RxJS/Subject(고성능 스트림, 멀티캐스트)

이벤트가 다량/고빈도이거나, 버퍼링·스로틀·리플레이 등 연산이 필요하면 RxJS가 깔끔합니다.

// bus.ts
import { Subject, filter } from "rxjs";

type Cmd =
  | { type: "REFRESH_DATA"; payload: { source?: string } }
  | { type: "OPEN_MODAL"; payload: { id: string } };

export const command$ = new Subject<Cmd>();

export const publish = (cmd: Cmd) => command$.next(cmd);

// 하위에서:
useEffect(() => {
  const sub = command$
    .pipe(filter(c => c.type === "REFRESH_DATA"))
    .subscribe(({ payload }) => { /* ... */ });
  return () => sub.unsubscribe();
}, []);

장점
	•	버퍼/리플레이/시간기반 연산 강력
단점
	•	러닝 커브, 리액트 외부 추상화

⸻

어떤 걸 고르면 좋을까?
	•	여러 하위에게 브로드캐스트 + 가볍게: Context Command Bus(패턴 1) 👍
	•	정확히 한 번 처리/감사 로그/DevTools: 전역 store 큐(패턴 2)
	•	특정 자식만 제어: ref(패턴 3)
	•	고빈도 스트림/버퍼링: RxJS(패턴 4)

⸻

실무 팁 (문제 방지 체크리스트)
	•	Unmount 안전성: 구독은 useEffect에서 등록/해제 철저히.
	•	중복 실행 방지: id 디듀프, once 옵션, 타임아웃.
	•	리플레이 필요성: 늦게 마운트된 컴포넌트도 받아야 하면 “최근 N개” 버퍼 구현.
	•	경계 나누기: 전역 Bus + 특정 영역(모달/에디터 등) 서브 Bus를 중첩 Provider로 스코프 분리.
	•	테스트: 핸들러를 순수 함수로 분리하고 Bus는 얇은 어댑터로 남기면 단위 테스트 쉬움.

⸻

원하시면 위 **Command Bus(패턴 1)**를 프로젝트 상황(예: Next.js/SSR, 타입 맵, 리플레이/디듀프 옵션 포함) 맞춰 프로덕션용 유틸로 다듬어 드릴게요. 어떤 이벤트 타입들이 필요한지도 알려주시면 바로 붙여볼 수 있게 만들어 드리겠습니다.