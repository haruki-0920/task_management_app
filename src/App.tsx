import { useState, useEffect } from 'react'

// --- 型定義 ---
interface Task {
  id: number;
  title: string;
  isCompleted: boolean;
  deadline: string; 
  label: string;    
}

type DisplayMode = 'label' | 'deadline';

function App() {
  // --- 状態管理 ---
  const [tasks, setTasks] = useState<Task[]>(() => {
    const savedTasks = localStorage.getItem("my-tasks");
    return savedTasks ? JSON.parse(savedTasks) : [];
  });
  const [inputTitle, setInputTitle] = useState("");
  const [inputDeadline, setInputDeadline] = useState(""); 
  const [inputLabel, setInputLabel] = useState(""); 
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  const [displayMode, setDisplayMode] = useState<DisplayMode>('label');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState<Task | null>(null);

  const [timeLeft, setTimeLeft] = useState(1500);
  const [isActive, setIsActive] = useState(false);
  
  // 【修正】入力欄は文字列で管理し、初期値を "25" にする
  const [inputMinutes, setInputMinutes] = useState("25");

  // --- 保存 ---
  useEffect(() => {
    localStorage.setItem("my-tasks", JSON.stringify(tasks));
  }, [tasks]);

  // --- タイマー駆動ロジック ---
  useEffect(() => {
    let timer: any;
    if (isActive && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      if (Notification.permission === "granted") new Notification("時間です！");
      setIsActive(false);
    }
    return () => clearInterval(timer);
  }, [isActive, timeLeft]);

  // --- タスク操作関数 ---
  const addTask = () => {
    if (inputTitle.trim() === "") return;
    const newTask: Task = {
      id: Date.now(),
      title: inputTitle,
      isCompleted: false,
      deadline: inputDeadline,
      label: inputLabel.trim() || "未分類"
    };
    setTasks([...tasks, newTask]);
    setInputTitle(""); setInputDeadline(""); setInputLabel(""); 
  };

  const saveEdit = () => {
    if (editValue) {
      setTasks(tasks.map(t => t.id === editValue.id ? editValue : t));
      setEditingId(null);
    }
  };

  // --- 期日別の分類論理 ---
  const getDeadlineGroup = (task: Task) => {
    if (task.isCompleted) return "8: 完了済み";
    if (!task.deadline) return "7: 期限なし";
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(task.deadline);
    target.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return "1: 期限切れ";
    if (diffDays === 0) return "2: 今日";
    if (diffDays === 1) return "3: 1日前 (明日)";
    if (diffDays === 2) return "4: 2日前";
    if (diffDays <= 7) return "5: 1週間前";
    return "6: 2週間以上前";
  };

  const groupedTasks: { [key: string]: Task[] } = {};
  if (displayMode === 'label') {
    Array.from(new Set(tasks.map(t => t.label))).forEach(l => {
      groupedTasks[l] = tasks.filter(t => t.label === l);
    });
  } else {
    tasks.forEach(task => {
      const group = getDeadlineGroup(task);
      if (!groupedTasks[group]) groupedTasks[group] = [];
      groupedTasks[group].push(task);
    });
  }

  const minutes = Math.floor(timeLeft / 60);
  const displaySeconds = (timeLeft % 60).toString().padStart(2, '0');

  return (
    <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      <h1>Task Management</h1>

      {/* 1. タスク入力 */}
      <div style={{ marginBottom: '20px', border: '1px solid #ccc', padding: '15px', borderRadius: '8px' }}>
        <input type="text" value={inputTitle} onChange={(e) => setInputTitle(e.target.value)} placeholder="タスク名" style={{ width: '100%', marginBottom: '10px', padding: '5px' }} />
        <div style={{ display: 'flex', gap: '10px' }}>
          <input type="date" value={inputDeadline} onChange={(e) => setInputDeadline(e.target.value)} />
          <input type="text" value={inputLabel} onChange={(e) => setInputLabel(e.target.value)} placeholder="ラベル" style={{ flex: 1, padding: '5px' }} />
          <button onClick={addTask}>追加</button>
        </div>
      </div>

      {/* 2. モード切替 */}
      <div style={{ marginBottom: '15px', display: 'flex', gap: '5px' }}>
        <button onClick={() => setDisplayMode('label')} style={{ flex: 1, padding: '8px', backgroundColor: displayMode === 'label' ? '#4A90E2' : '#eee', color: displayMode === 'label' ? '#fff' : '#000', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>ラベル別</button>
        <button onClick={() => setDisplayMode('deadline')} style={{ flex: 1, padding: '8px', backgroundColor: displayMode === 'deadline' ? '#4A90E2' : '#eee', color: displayMode === 'deadline' ? '#fff' : '#000', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>期日別</button>
      </div>

      {/* 3. タスクリスト */}
      <div>
        {Object.keys(groupedTasks).sort().map(groupKey => {
          const tasksInGroup = groupedTasks[groupKey];
          const isOpen = openGroups.includes(groupKey);
          const groupName = displayMode === 'deadline' ? groupKey.split(': ')[1] : groupKey;

          return (
            <div key={groupKey} style={{ marginBottom: '8px', border: '1px solid #eee', borderRadius: '5px' }}>
              <div onClick={() => setOpenGroups(prev => prev.includes(groupKey) ? prev.filter(g => g !== groupKey) : [...prev, groupKey])} style={{ backgroundColor: '#fdfdfd', padding: '10px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                <span style={{ color: groupKey.includes('期限切れ') ? '#d32f2f' : '#333' }}>{isOpen ? '▼' : '▶'} {groupName} ({tasksInGroup.length})</span>
              </div>
              {isOpen && (
                <ul style={{ padding: '0 10px', margin: 0, listStyle: 'none' }}>
                  {tasksInGroup.map(task => (
                    <li key={task.id} style={{ display: 'flex', padding: '10px 0', borderBottom: '1px solid #f9f9f9', alignItems: 'center' }}>
                      <input type="checkbox" checked={task.isCompleted} onChange={() => setTasks(tasks.map(t => t.id === task.id ? { ...t, isCompleted: !t.isCompleted } : t))} />
                      {editingId === task.id ? (
                        <div style={{ flexGrow: 1, marginLeft: '10px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                          <input type="text" value={editValue?.title} onChange={e => setEditValue({...editValue!, title: e.target.value})} />
                          <div style={{ display: 'flex', gap: '5px' }}>
                            <input type="date" value={editValue?.deadline} onChange={e => setEditValue({...editValue!, deadline: e.target.value})} />
                            <input type="text" value={editValue?.label} onChange={e => setEditValue({...editValue!, label: e.target.value})} style={{ width: '80px' }} />
                            <button onClick={saveEdit}>保存</button>
                          </div>
                        </div>
                      ) : (
                        <div onClick={() => { setEditingId(task.id); setEditValue({...task}); }} style={{ flexGrow: 1, marginLeft: '10px', cursor: 'pointer', opacity: task.isCompleted ? 0.5 : 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '10px', background: '#eee', padding: '1px 4px', borderRadius: '3px', color: '#666' }}>{task.label}</span>
                            <span style={{ textDecoration: task.isCompleted ? 'line-through' : 'none', fontWeight: '500' }}>{task.title}</span>
                          </div>
                          <div style={{ fontSize: '11px', color: '#999', marginTop: '2px' }}>〆切: {task.deadline || '設定なし'}</div>
                        </div>
                      )}
                      <button onClick={() => setTasks(tasks.filter(t => t.id !== task.id))} style={{ marginLeft: '10px', fontSize: '12px' }}>削除</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      {/* 4. タイマーエリア (入力まわりを修正) */}
      <div style={{ backgroundColor: '#f0f0f0', padding: '15px', borderRadius: '10px', marginTop: '30px', textAlign: 'center' }}>
        <div style={{ fontSize: '32px', fontWeight: 'bold' }}>{minutes}:{displaySeconds}</div>
        <div style={{ margin: '10px 0' }}>
          {/* 【修正】type="text" または "number" ですが、ステートを文字列として扱う */}
          <input 
            type="number" 
            value={inputMinutes} 
            onChange={(e) => setInputMinutes(e.target.value)} 
            style={{ width: '50px', textAlign: 'center', padding: '3px' }} 
          /> 分 
          <button onClick={() => { 
            const m = parseInt(inputMinutes) || 0; // セットする時だけ数値化
            setTimeLeft(m * 60); 
            setIsActive(false); 
          }} style={{ marginLeft: '5px' }}>セット</button>
        </div>
        <button onClick={() => setIsActive(!isActive)} style={{ padding: '8px 20px', borderRadius: '20px', cursor: 'pointer' }}>
          {isActive ? '一時停止' : 'スタート'}
        </button>
      </div>
    </div>
  );
}

export default App;