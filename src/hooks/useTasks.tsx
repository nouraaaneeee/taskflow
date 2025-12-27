import { useState, useEffect } from 'react';

import { supabase } from '@/integrations/supabase/client';
import { Task, TaskFormData, TaskStatus, TaskPriority } from '@/types/task';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const fetchTasks = async () => {
    if (!user) {
      setTasks([]);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .order('position', { ascending: true });

      if (error) throw error;

      const typedTasks: Task[] = (data || []).map((task: any) => ({
        ...task,
        status: task.status as TaskStatus,
        priority: task.priority as TaskPriority,
      }));

      setTasks(typedTasks);
    } catch (error) {
      console.error('Error fetching tasks:', error);
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [user]);

  const createTask = async (data: TaskFormData) => {
    if (!user) {
      toast.error('Vous devez être connecté pour créer une tâche');
      return;
    }

    try {
      // calcul de la position max pour la colonne "todo"
      const todoTasks = tasks.filter((t) => t.status === 'todo');
      const maxPosition =
        todoTasks.length > 0
          ? Math.max(...todoTasks.map((t) => t.position ?? 0)) + 1
          : 0;

      const { error } = await supabase.from('tasks').insert({
        title: data.title,
        description: data.description || null,
        priority: data.priority, // 'low' | 'medium' | 'high'
        deadline: data.deadline || null,
        user_id: user.id, // doit correspondre à la colonne user_id de ta table
        status: 'todo' as TaskStatus, // 'todo' | 'in_progress' | 'done'
        position: maxPosition,
      });

      if (error) throw error;

      toast.success('Task created');
      await fetchTasks();
    } catch (error: any) {
      console.error('Error creating task:', error);
      toast.error(error?.message || 'Failed to create task');
    }
  };

  const updateTask = async (id: string, data: Partial<Task>) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .update(data)
        .eq('id', id);

      if (error) throw error;

      await fetchTasks();
    } catch (error) {
      console.error('Error updating task:', error);
      toast.error('Failed to update task');
    }
  };

  const deleteTask = async (id: string) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast.success('Task deleted');
      await fetchTasks();
    } catch (error) {
      console.error('Error deleting task:', error);
      toast.error('Failed to delete task');
    }
  };

  const moveTask = async (taskId: string, newStatus: TaskStatus) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .update({ status: newStatus })
        .eq('id', taskId);

      if (error) throw error;

      await fetchTasks();
    } catch (error) {
      console.error('Error moving task:', error);
      toast.error('Failed to move task');
    }
  };

  return {
    tasks,
    loading,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    refetch: fetchTasks,
  };
}
