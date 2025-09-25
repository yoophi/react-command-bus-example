import { Child } from './components/Child';
import { InvokeCommand } from './components/InvokeCommand';
import { RerenderMe } from './components/RerenderMe';
import { RefreshEffect } from './components/RefreshEffect';
import { usePublishCommand } from './context/command-bus';

function App() {
  const publish = usePublishCommand();
  return <div>Hello, world!
    <Child name="Child 1" />
    <Child name="Child 2" />
    <Child name="Child 3" />
    <button onClick={() => publish("LOG", { message: "Hello, world!" })}>Log</button>
    <hr />
    <RerenderMe />
    <hr />
    <RefreshEffect />
    <hr />
    <InvokeCommand />
  </div>
}

export default App
