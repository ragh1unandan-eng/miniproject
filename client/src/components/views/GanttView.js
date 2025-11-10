import React from 'react';
import { format, differenceInDays, startOfWeek, endOfWeek, eachDayOfInterval } from 'date-fns';
import { motion } from 'framer-motion';

const GanttView = ({ tasks, onUpdate }) => {
  // Get date range from tasks
  const getDateRange = () => {
    if (tasks.length === 0) {
      const today = new Date();
      return {
        start: startOfWeek(today),
        end: endOfWeek(today, { addWeeks: 1 }),
      };
    }

    const dates = tasks
      .filter((t) => t.startDate || t.dueDate)
      .map((t) => {
        if (t.startDate && t.dueDate) {
          return [new Date(t.startDate), new Date(t.dueDate)];
        }
        if (t.dueDate) {
          const start = new Date(t.dueDate);
          start.setDate(start.getDate() - 7);
          return [start, new Date(t.dueDate)];
        }
        return null;
      })
      .filter(Boolean)
      .flat();

    if (dates.length === 0) {
      const today = new Date();
      return {
        start: startOfWeek(today),
        end: endOfWeek(today, { addWeeks: 1 }),
      };
    }

    const minDate = new Date(Math.min(...dates));
    const maxDate = new Date(Math.max(...dates));

    return {
      start: startOfWeek(minDate),
      end: endOfWeek(maxDate, { addWeeks: 1 }),
    };
  };

  const { start, end } = getDateRange();
  const days = eachDayOfInterval({ start, end });
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  const getTaskPosition = (task) => {
    if (!task.startDate && !task.dueDate) return null;

    const taskStart = task.startDate ? new Date(task.startDate) : new Date(task.dueDate);
    const taskEnd = task.dueDate ? new Date(task.dueDate) : new Date(taskStart);
    taskEnd.setDate(taskEnd.getDate() + 1);

    const daysFromStart = differenceInDays(taskStart, start);
    const duration = differenceInDays(taskEnd, taskStart);

    return {
      left: `${(daysFromStart / days.length) * 100}%`,
      width: `${(duration / days.length) * 100}%`,
    };
  };

  const getPriorityColor = (priority) => {
    const colors = {
      urgent: 'bg-red-500',
      high: 'bg-orange-500',
      medium: 'bg-yellow-500',
      low: 'bg-green-500',
    };
    return colors[priority] || colors.medium;
  };

  return (
    <div className="card overflow-x-auto">
      <div className="min-w-full">
        {/* Header */}
        <div className="flex border-b border-gray-200">
          <div className="w-64 flex-shrink-0 p-4 font-semibold text-gray-900 border-r border-gray-200">
            Task
          </div>
          <div className="flex-1">
            {weeks.map((week, weekIndex) => (
              <div key={weekIndex} className="flex border-b border-gray-200 last:border-b-0">
                {week.map((day, dayIndex) => (
                  <div
                    key={dayIndex}
                    className="flex-1 p-2 text-center text-xs text-gray-600 border-r border-gray-200 last:border-r-0 min-w-[80px]"
                  >
                    <div>{format(day, 'EEE')}</div>
                    <div className="font-semibold">{format(day, 'd')}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Tasks */}
        <div className="relative">
          {tasks.length === 0 ? (
            <div className="p-8 text-center text-gray-500">No tasks yet</div>
          ) : (
            tasks.map((task, index) => {
              const position = getTaskPosition(task);
              if (!position) return null;

              return (
                <div
                  key={task.id}
                  className="flex border-b border-gray-200 hover:bg-gray-50"
                >
                  <div className="w-64 flex-shrink-0 p-4 border-r border-gray-200">
                    <div className="font-medium text-gray-900">{task.title}</div>
                    {task.project && (
                      <div className="text-sm text-gray-500">{task.project.name}</div>
                    )}
                  </div>
                  <div className="flex-1 relative">
                    <div
                      className={`absolute top-2 bottom-2 rounded ${getPriorityColor(task.priority)} opacity-80 hover:opacity-100 transition-opacity`}
                      style={{
                        left: position.left,
                        width: position.width,
                      }}
                    >
                      <div className="h-full flex items-center px-2">
                        <span className="text-white text-xs font-medium truncate">
                          {task.title}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default GanttView;

