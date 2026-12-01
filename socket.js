import { io } from "socket.io-client";

const URL = process.env.NEXT_PUBLIC_SERVER_URL || "https://chess2server.fly.dev";
const socket = io(URL, { autoConnect: false, withCredentials: true });
socket.onAny((event, ...args) => {
  console.log(event, args);
});
socket.onAnyOutgoing((event, ...args) => {
  console.log(event);
});
export default socket;
