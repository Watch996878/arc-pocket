"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther } from "viem";
import { ConnectButton } from "./ConnectButton";

const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0") as `0x${string}`;
const ABI = [
  { name: "create", type: "function", stateMutability: "payable", inputs: [{ name: "child", type: "address" }, { name: "task", type: "string" }], outputs: [] },
  { name: "submit", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "approve", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getChore", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "parent", type: "address" }, { name: "child", type: "address" }, { name: "task", type: "string" }, { name: "reward", type: "uint256" }, { name: "status", type: "uint8" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getAsChild", type: "function", stateMutability: "view", inputs: [{ name: "u", type: "address" }], outputs: [{ type: "uint256[]" }] },
  { name: "totalChores", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;
const fmt = (a: string) => `${a.slice(0,6)}...${a.slice(-4)}`;
const STATUS = ["Open","Submitted","Paid"];

function ChoreRow({ id, address, busy, w }: any) {
  const { data: c, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getChore", args: [id] });
  if (!c) return null;
  const isChild = address?.toLowerCase() === c.child.toLowerCase();
  const isParent = address?.toLowerCase() === c.parent.toLowerCase();
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl px-4 py-3 space-y-2">
      <div className="flex justify-between"><span className="font-bold text-sm">{c.task}</span><span className="text-amber-400 font-bold">{formatEther(c.reward)} USDC</span></div>
      <div className="flex justify-between items-center"><span className="text-xs text-gray-500">{STATUS[c.status]}</span>
        {c.status===0 && isChild && <button onClick={()=>w("submit",id)} disabled={busy} className="px-3 py-1 bg-amber-500 text-black text-xs font-bold rounded-lg hover:bg-amber-400 disabled:opacity-40">Mark Done</button>}
        {c.status===1 && isParent && <button onClick={()=>w("approve",id)} disabled={busy} className="px-3 py-1 bg-green-500 text-black text-xs font-bold rounded-lg hover:bg-green-400 disabled:opacity-40">Approve & Pay</button>}
      </div>
    </div>
  );
}

export default function App() {
  const { address, isConnected } = useAccount();
  const [tab, setTab] = useState<"mine"|"create">("mine");
  const [form, setForm] = useState({ child: "", task: "", reward: "5" });
  const { data: total, refetch: rTotal } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalChores" });
  const { data: mine, refetch: rMy } = useReadContract({ address: ADDR, abi: ABI, functionName: "getAsChild", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { writeContract, data: txHash, isPending, reset } = useWriteContract();
  const { isSuccess, isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: txHash, query: { enabled: !!txHash } });
  useEffect(() => { if(!isSuccess) return; rTotal(); rMy(); reset(); setForm({child:"",task:"",reward:"5"}); }, [isSuccess]); // eslint-disable-line
  const busy = isPending || isConfirming;
  const w = (fn: string, id: bigint) => writeContract({ address: ADDR, abi: ABI, functionName: fn as any, args: [id] });
  const ids = total ? Array.from({length: Number(total)}, (_,i)=>BigInt(i)) : [];

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="text-2xl">🧹</span><span className="font-bold text-lg">Arc Pocket</span><span className="text-xs bg-green-500/20 text-green-400 border border-green-500/30 px-2 py-0.5 rounded-full">{total?.toString() ?? "0"} chores</span></div>
        <ConnectButton />
      </header>
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center"><h1 className="text-4xl font-extrabold bg-gradient-to-br from-green-400 to-teal-500 bg-clip-text text-transparent">Pocket Money 🧹</h1><p className="text-gray-400 text-sm mt-1">Do chores, earn USDC when approved</p></div>
        {busy && <div className="text-center text-sm text-green-400 bg-green-500/10 border border-green-500/20 rounded-xl py-3 animate-pulse">{isPending ? "Confirm in wallet..." : "Processing..."}</div>}
        <div className="flex gap-2">{(["mine","create"] as const).map(t => <button key={t} onClick={() => setTab(t)} className={`flex-1 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${tab===t?"bg-green-500 text-black":"bg-gray-800 text-gray-400 hover:bg-gray-700"}`}>{t==="create"?"Assign Chore":"My Chores"}</button>)}</div>
        {tab === "create" && <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Child Address</label><input value={form.child} onChange={e=>setForm(f=>({...f,child:e.target.value}))} placeholder="0x..." className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-green-500" /></div>
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Task</label><input value={form.task} onChange={e=>setForm(f=>({...f,task:e.target.value}))} placeholder="Clean your room" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-green-500" /></div>
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Reward (USDC)</label><input value={form.reward} onChange={e=>setForm(f=>({...f,reward:e.target.value}))} type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-green-500" /></div>
          <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"create",args:[form.child as `0x${string}`,form.task],value:parseEther(form.reward||"0")})} disabled={!isConnected||busy||!form.child||!form.task} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-green-500 to-teal-500 text-black hover:opacity-90 disabled:opacity-40">{busy?"...":"Assign Chore 🧹"}</button>
        </div>}
        {tab === "mine" && <div className="space-y-2">
          {mine && mine.length > 0 && <><h2 className="text-xs text-gray-500 uppercase tracking-widest">Chores for me</h2>{mine.slice().reverse().map(id => <ChoreRow key={id.toString()} id={id} address={address} busy={busy} w={w} />)}</>}
          <h2 className="text-xs text-gray-500 uppercase tracking-widest pt-2">All chores</h2>{ids.slice().reverse().slice(0,15).map(id => <ChoreRow key={"a"+id.toString()} id={id} address={address} busy={busy} w={w} />)}
        </div>}
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-green-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}
