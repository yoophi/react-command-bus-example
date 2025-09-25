import { useCommand } from '../context/command-bus'

export const Child = ({ name }: { name: string }) => {
  useCommand("LOG", ({ message }) => {
    console.log(name, message);
  });

  return (
    <div>Child {name}</div>
  )
}
