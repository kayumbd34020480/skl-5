
import React, { useState, useEffect } from 'react';
import { User, WorkLog, Attendance } from '../types';
import { db } from '../services/db';
import { ICONS, PLATFORMS } from '../constants';

interface AdminPanelProps {
  onProcessing?: (isProcessing: boolean, message?: string) => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ onProcessing }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [logs, setLogs] = useState<WorkLog[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [filterUser, setFilterUser] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<string>('');
  const [filterWorkDate, setFilterWorkDate] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'requests' | 'work' | 'attendance' | 'banlist'>('requests');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  
  const [selectedAttendanceUserId, setSelectedAttendanceUserId] = useState<string | null>(null);
  const [tippingUserId, setTippingUserId] = useState<string | null>(null);
  const [tipAmount, setTipAmount] = useState('');
  const [tipReason, setTipReason] = useState('');
  
  const [deductingUserId, setDeductingUserId] = useState<string | null>(null);
  const [deductAmount, setDeductAmount] = useState('');
  const [deductReason, setDeductReason] = useState('');

  const triggerAction = async (msg: string, action: () => Promise<void>) => {
    if (onProcessing) onProcessing(true, msg);
    try {
      await action();
    } finally {
      if (onProcessing) onProcessing(false);
    }
  };

  useEffect(() => {
    const unsubUsers = db.subscribeToUsers((u) => { setUsers(u); if (loading) setLoading(false); });
    const unsubLogs = db.subscribeToWorkLogs(undefined, (l) => setLogs(l));
    const unsubAtt = db.subscribeToAttendance(undefined, (a) => setAttendance(a));
    return () => { unsubUsers(); unsubLogs(); unsubAtt(); };
  }, []);

  const handleApprove = (logId: string, userId: string, amount: number) => {
    triggerAction("Approving Log", () => db.approveWorkLog(logId, userId, amount));
  };

  const handleReject = (logId: string) => {
    triggerAction("Rejecting Log", () => db.rejectWorkLog(logId));
  };

  const handleSendTip = (userId: string) => {
    const amount = parseFloat(tipAmount);
    if (isNaN(amount) || amount <= 0) return;
    triggerAction("Sending Gift", async () => {
      await db.sendTip(userId, amount, tipReason || "Special Gift from Admin");
      setTipAmount(''); setTipReason(''); setTippingUserId(null);
    });
  };

  const handleDeduct = (userId: string) => {
    const amount = parseFloat(deductAmount);
    if (isNaN(amount) || amount <= 0) return;
    triggerAction("Adjusting Balance", async () => {
      await db.deductBalance(userId, amount, deductReason || "Balance Adjustment");
      setDeductAmount(''); setDeductReason(''); setDeductingUserId(null);
    });
  };

  const handleToggleBan = (user: User) => {
    if (user.role === 'admin') return;
    const msg = user.isBanned ? `Unban ${user.fullName}?` : `Ban ${user.fullName}?`;
    if (window.confirm(msg)) {
      triggerAction(user.isBanned ? "Unbanning" : "Banning", () => db.updateUserStatus(user.id, !user.isBanned));
    }
  };

  if (loading) return <div className="py-20 text-center animate-pulse font-black text-slate-300 uppercase">Syncing Dashboard...</div>;

  const pendingRequests = logs.filter(l => l.status === 'pending');
  const activeUsers = users.filter(u => !u.isBanned);
  const bannedUsers = users.filter(u => u.isBanned);

  return (
    <div className="space-y-6 sm:space-y-12 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="px-1">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-none">Admin Center</h2>
          <p className="text-slate-500 text-sm font-medium mt-2 italic">Operations Control</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        <div className="bg-indigo-600 p-4 rounded-3xl text-white shadow-lg"><p className="text-[10px] font-black uppercase tracking-widest">Team</p><p className="text-xl sm:text-3xl font-black mt-1">{activeUsers.length}</p></div>
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm"><p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Pending</p><p className="text-xl sm:text-3xl font-black text-amber-500 mt-1">{pendingRequests.length}</p></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10">
        <div className="lg:col-span-4 space-y-4">
          <h3 className="text-sm font-black text-slate-400 px-1 uppercase tracking-widest">Squad Control</h3>
          <div className="flex lg:flex-col overflow-x-auto pb-4 lg:pb-0 gap-3">
            {activeUsers.map(u => (
              <div key={u.id} className="flex-shrink-0 w-64 lg:w-full p-5 rounded-[2rem] border bg-white shadow-sm flex flex-col gap-3">
                <div className="flex justify-between items-start">
                  <div className="truncate"><p className="font-black text-slate-900 truncate">{u.fullName}</p></div>
                  <p className="font-black text-indigo-600 whitespace-nowrap">৳ {u.totalEarnings.toLocaleString()}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setTippingUserId(u.id)} className="py-2 bg-emerald-50 text-emerald-600 text-[10px] font-black rounded-xl border border-emerald-100 uppercase">Gift</button>
                  <button onClick={() => setDeductingUserId(u.id)} className="py-2 bg-red-50 text-red-600 text-[10px] font-black rounded-xl border border-red-100 uppercase">Remove</button>
                  <button onClick={() => handleToggleBan(u)} className="col-span-2 py-2 text-[10px] font-black rounded-xl border border-slate-100 uppercase text-slate-400 hover:bg-red-50 hover:text-red-600">Ban</button>
                </div>
                {tippingUserId === u.id && (
                  <div className="space-y-2 animate-in slide-in-from-top-1">
                    <input type="number" placeholder="৳" value={tipAmount} onChange={(e) => setTipAmount(e.target.value)} className="w-full bg-slate-50 border p-2 rounded-xl text-xs font-black outline-none" />
                    <button onClick={() => handleSendTip(u.id)} className="w-full bg-emerald-600 text-white py-2 rounded-xl text-[10px] font-black uppercase">Send</button>
                  </div>
                )}
                {deductingUserId === u.id && (
                  <div className="space-y-2 animate-in slide-in-from-bottom-1">
                    <input type="number" placeholder="৳" value={deductAmount} onChange={(e) => setDeductAmount(e.target.value)} className="w-full bg-slate-50 border p-2 rounded-xl text-xs font-black outline-none" />
                    <button onClick={() => handleDeduct(u.id)} className="w-full bg-red-600 text-white py-2 rounded-xl text-[10px] font-black uppercase">Deduct</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="flex bg-slate-100 p-1 rounded-2xl w-fit">
            <button onClick={() => setActiveTab('requests')} className={`px-5 py-2.5 rounded-xl text-[11px] font-black transition-all ${activeTab === 'requests' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}>Requests ({pendingRequests.length})</button>
            <button onClick={() => setActiveTab('banlist')} className={`px-5 py-2.5 rounded-xl text-[11px] font-black transition-all ${activeTab === 'banlist' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}>Ban List</button>
          </div>
          <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-xl p-6 sm:p-8">
            {activeTab === 'requests' && pendingRequests.map(req => (
              <div key={req.id} className="bg-slate-50 rounded-3xl p-6 border mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex-1">
                  <p className="text-sm font-black text-slate-900 mb-1">{req.description}</p>
                  <p className="text-[10px] text-slate-400 font-bold">Worker: <span className="text-indigo-600">{users.find(u => u.id === req.userId)?.fullName}</span></p>
                </div>
                <div className="flex items-center gap-4">
                  <p className="text-xl font-black text-slate-900 tracking-tighter">৳{req.earning}</p>
                  <div className="flex gap-2">
                    <button onClick={() => handleApprove(req.id, req.userId, req.earning)} className="bg-emerald-600 text-white text-[10px] font-black px-4 py-2.5 rounded-xl uppercase">Approve</button>
                    <button onClick={() => handleReject(req.id)} className="bg-white text-red-600 border border-red-100 text-[10px] font-black px-4 py-2.5 rounded-xl uppercase">Reject</button>
                  </div>
                </div>
              </div>
            ))}
            {activeTab === 'requests' && pendingRequests.length === 0 && <div className="text-center py-20 font-black text-slate-300 uppercase tracking-widest text-[10px]">Queue Empty</div>}
            
            {activeTab === 'banlist' && bannedUsers.map(u => (
              <div key={u.id} className="flex items-center justify-between p-4 bg-red-50 rounded-2xl border border-red-100 mb-2">
                <span className="text-sm font-black text-slate-900">{u.fullName}</span>
                <button onClick={() => handleToggleBan(u)} className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase">Unban</button>
              </div>
            ))}
            {activeTab === 'banlist' && bannedUsers.length === 0 && <div className="text-center py-20 font-black text-slate-300 uppercase tracking-widest text-[10px]">No Banned Users</div>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
