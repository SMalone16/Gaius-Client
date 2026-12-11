import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createServer} from "node:net";
import {once} from "node:events";
import {WebSocket} from "ws";

const scratch=mkdtempSync(join(tmpdir(),"tigercraft-relay-smoke-"));
const origin="http://127.0.0.1:8780";
const endpoint="ws://127.0.0.1:8781/tunnel";
const sockets=new Set();
const target=createServer(socket=>{sockets.add(socket);socket.on("close",()=>sockets.delete(socket));});
let child;
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function request(host,port,expectSuccess){
  const ws=new WebSocket(endpoint,{origin});
  try {
    const result=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error("relay request timed out")),5000);
      const finish=(error,value)=>{clearTimeout(timer);error?reject(error):resolve(value);};
      ws.once("error",error=>finish(error));
      ws.once("open",()=>ws.send(JSON.stringify({type:"connect",host,port})));
      ws.on("message",raw=>{
        const data=JSON.parse(raw.toString());
        if(data.type==="connected")finish(undefined,{connected:true,data});
      });
      ws.once("close",(code,reason)=>finish(undefined,{connected:false,code,reason:reason.toString()}));
    });
    assert.equal(result.connected,expectSuccess,JSON.stringify(result));
    if(expectSuccess){assert.equal(result.data.remotePort,25565);}
    else {assert.equal(result.code,1008);assert.match(result.reason,/TigerCraft relay only permits/);}
  } finally {ws.terminate();}
}
try{
  target.listen(25565,"127.0.0.1");
  await once(target,"listening");
  // Empty profile directory is intentional: this exercises destination admission only,
  // without game-derived metadata or any Minecraft binaries.
  child=spawn(process.execPath,["dist/main.js"],{
    env:{PATH:process.env.PATH,HOME:process.env.HOME,
      GAIUS_TIGERCRAFT_LOCAL_ONLY:"1",GAIUS_BRIDGE_PROTOCOL_DIRECTORY:scratch,
      GAIUS_BRIDGE_HOST:"127.0.0.1",GAIUS_BRIDGE_PORT:"8781",
      GAIUS_ALLOWED_HOSTS:"127.0.0.1",GAIUS_ALLOW_PRIVATE_TARGETS:"1",
      GAIUS_ALLOWED_ORIGINS:origin,GAIUS_ALLOWED_RESOURCE_PACK_HOSTS:"disabled.invalid",
      GAIUS_PROXY_KEEPALIVES:"0",GAIUS_MAXIMUM_CONNECTIONS:"8"},stdio:"inherit"});
  let ready=false;
  for(let i=0;i<50;i++){
    if(child.exitCode!==null)throw new Error("relay exited before ready");
    try{const r=await fetch("http://127.0.0.1:8781/health",{signal:AbortSignal.timeout(500)});if(r.ok){ready=true;break;}}catch{}
    await pause(100);
  }
  assert(ready,"relay did not become ready");
  await request("127.0.0.1",25566,false);
  await request("localhost",25565,false);
  await request("server-"+"0".repeat(32)+".gaius-local",25565,false);
  await request("127.0.0.1",25565,true);
  console.log("PASS: wrong port, host and LAN routes blocked; fixed endpoint accepted.");
}finally{
  if(child && child.exitCode===null){const exited=once(child,"exit");child.kill("SIGTERM");const timeout=setTimeout(()=>child.kill("SIGKILL"),3000);await exited;clearTimeout(timeout);}
  for(const socket of sockets)socket.destroy();
  if(target.listening)await new Promise(resolve=>target.close(resolve));
  rmSync(scratch,{recursive:true,force:true});
}
