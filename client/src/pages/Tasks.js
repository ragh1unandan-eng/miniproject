import React, { useState, useEffect } from 'react';
import { taskAPI } from '../services/api';
import { useSocket } from '../contexts/SocketContext';
import ListView from '../components/views/ListViewFixed';
import KanbanView from '../components/views/KanbanView';
import TableView from '../components/views/TableView';
import GanttView from '../components/views/GanttView';
import { motion } from 'framer-motion';
import { ViewColumnsIcon, ListBulletIcon, TableCellsIcon, ChartBarIcon } from '@heroicons/react/24/outline';

const Tasks = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('list'); // list, kanban, table, gantt
  const socket = useSocket();

  useEffect(() => {
    fetchTasks();

    if (socket) {
      socket.on('task-created', () => fetchTasks());
      socket.on('task-updated', () => fetchTasks());
      socket.on('task-deleted', () => fetchTasks());
    }

    return () => {
      if (socket) {
        socket.off('task-created');
        socket.off('task-updated');
        socket.off('task-deleted');
      }
    };
  }, [socket]);

  const fetchTasks = async () => {
    try {
      const res = await taskAPI.getAll();
      setTasks(res.data);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const viewOptions = [
    { id: 'list', name: 'List', icon: ListBulletIcon },
    { id: 'kanban', name: 'Kanban', icon: ViewColumnsIcon },
    { id: 'table', name: 'Table', icon: TableCellsIcon },
    { id: 'gantt', name: 'Gantt', icon: ChartBarIcon },
  ];

  // Filter / Sort state
  const [filterPriority, setFilterPriority] = useState('all');
  const [sortBy, setSortBy] = useState('none'); // 'dueDateAsc','dueDateDesc','priorityDesc','priorityAsc'

  const priorityWeight = (p) => {
    switch (p) {
      case 'urgent': return 4;
      case 'high': return 3;
      case 'medium': return 2;
      case 'low': return 1;
      default: return 0;
    }
  };

  const getProcessedTasks = () => {
    let processed = [...tasks];
    if (filterPriority !== 'all') {
      processed = processed.filter(t => t.priority === filterPriority);
    }
    if (sortBy === 'dueDateAsc') {
      processed.sort((a,b) => new Date(a.dueDate || 0) - new Date(b.dueDate || 0));
    } else if (sortBy === 'dueDateDesc') {
      processed.sort((a,b) => new Date(b.dueDate || 0) - new Date(a.dueDate || 0));
    } else if (sortBy === 'priorityDesc') {
      processed.sort((a,b) => priorityWeight(b.priority) - priorityWeight(a.priority));
    } else if (sortBy === 'priorityAsc') {
      processed.sort((a,b) => priorityWeight(a.priority) - priorityWeight(b.priority));
    }
    return processed;
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Tasks</h1>
        <div className="flex items-center space-x-2 bg-gray-100 p-1 rounded-lg">
          {viewOptions.map((option) => {
            const Icon = option.icon;
            return (
              <button
                key={option.id}
                onClick={() => setView(option.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-md transition-colors ${
                  view === option.id
                    ? 'bg-white text-primary-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{option.name}</span>
              </button>
            );
          })}
        </div>
      <div className="flex items-center space-x-3">
        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
          className="input-field text-sm"
        >
          <option value="all">All priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="input-field text-sm"
        >
          <option value="none">No sort</option>
          <option value="dueDateAsc">Due date ↑</option>
          <option value="dueDateDesc">Due date ↓</option>
          <option value="priorityDesc">Priority ↑</option>
          <option value="priorityAsc">Priority ↓</option>
        </select>
      </div>
      </div>

  {view === 'list' && <ListView tasks={getProcessedTasks()} onUpdate={fetchTasks} />}
  {view === 'kanban' && <KanbanView tasks={getProcessedTasks()} onUpdate={fetchTasks} />}
  {view === 'table' && <TableView tasks={getProcessedTasks()} onUpdate={fetchTasks} />}
  {view === 'gantt' && <GanttView tasks={getProcessedTasks()} onUpdate={fetchTasks} />}
    </div>
  );
};

export default Tasks;

