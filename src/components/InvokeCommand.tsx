import { usePublishCommand } from '../context/command-bus';


export const InvokeCommand = () => {
  const publish = usePublishCommand();
  return (
    <div>
      <div>InvokeCommand</div>
      <button onClick={() => publish("LOG", { message: "Hello, from `InvokeCommand`!" })}>Log</button>
      <button onClick={() => publish("REFRESH")}>REFRESH</button>
    </div>
  )
}
