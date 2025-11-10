import React, { useState } from 'react';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import { taskAPI } from '../../services/api';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';

const KanbanView = ({ tasks, onUpdate }) => {
  const columns = [
    { id: 'todo', title: 'To Do', color: 'bg-gray-100' },
    { id: 'in_progress', title: 'In Progress', color: 'bg-blue-100' },
    { id: 'review', title: 'Review', color: 'bg-yellow-100' },
    { id: 'done', title: 'Done', color: 'bg-green-100' },
  ];

  const getTasksByStatus = (status) => {
    return tasks.filter((task) => task.status === status);
  };

  const handleDragEnd = async (result) => {
    if (!result.destination) return;

    const { draggableId, destination } = result;
    const newStatus = destination.droppableId;

    try {
      await taskAPI.update(draggableId, { status: newStatus });
      toast.success('Task moved!');
      onUpdate();
    } catch (error) {
      toast.error('Failed to update task');
    }
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {columns.map((column) => {
          const columnTasks = getTasksByStatus(column.id);
          return (
            <div key={column.id} className="flex flex-col">
              <div className={`${column.color} px-4 py-2 rounded-t-lg`}>
                <h3 className="font-semibold text-gray-900">
                  {column.title} ({columnTasks.length})
                </h3>
              </div>
              <Droppable droppableId={column.id}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`flex-1 bg-gray-50 rounded-b-lg p-4 min-h-[400px] ${
                      snapshot.isDraggingOver ? 'bg-gray-100' : ''
                    }`}
                  >
                    <div className="space-y-3">
                      {columnTasks.map((task, index) => (
                        <Draggable key={task.id} draggableId={task.id} index={index}>
                          {(provided, snapshot) => (
                            <motion.div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className={`card cursor-move ${
                                snapshot.isDragging ? 'shadow-lg' : ''
                              }`}
                            >
                              <h4 className="font-medium text-gray-900 mb-2">{task.title}</h4>
                              {task.description && (
                                <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                                  {task.description}
                                </p>
                              )}
                              <div className="flex items-center justify-between mt-2">
                                <span
                                  className={`px-2 py-1 text-xs font-medium rounded-full ${
                                    task.priority === 'urgent'
                                      ? 'bg-red-100 text-red-800'
                                      : task.priority === 'high'
                                      ? 'bg-orange-100 text-orange-800'
                                      : 'bg-gray-100 text-gray-800'
                                  }`}
                                >
                                  {task.priority}
                                </span>
                                {task.assignee && (
                                  <div className="h-6 w-6 rounded-full bg-primary-500 flex items-center justify-center text-white text-xs">
                                    {task.assignee.username?.charAt(0).toUpperCase()}
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
      </div>
    </DragDropContext>
  );
};

export default KanbanView;

