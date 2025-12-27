import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Task, TaskStatus } from '@/types/task';
import { TaskCard } from './TaskCard';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface TaskColumnProps {
  status: TaskStatus;
  title: string;
  tasks: Task[];
  onAddTask: () => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
}

const statusConfig: Record<TaskStatus, { color: string; bgColor: string }> = {
  todo: { color: 'bg-status-todo', bgColor: 'bg-status-todo/10' },
  in_progress: { color: 'bg-status-progress', bgColor: 'bg-status-progress/10' },
  done: { color: 'bg-status-done', bgColor: 'bg-status-done/10' },
};

export function TaskColumn({
  status,
  title,
  tasks,
  onAddTask,
  onEditTask,
  onDeleteTask,
}: TaskColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
  });

  const taskIds = tasks.map((t) => t.id);

  return (
    <div className="flex flex-col h-full min-w-[300px] max-w-[350px] flex-1">
      <div className="flex items-center justify-between mb-4 px-1">
        <div className="flex items-center gap-2.5">
          <span className={cn('w-2.5 h-2.5 rounded-full', statusConfig[status].color)} />
          <h3 className="font-display font-semibold text-foreground">{title}</h3>
          <span className="text-xs font-medium text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
            {tasks.length}
          </span>
        </div>
        {status === 'todo' && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-primary"
            onClick={onAddTask}
          >
            <Plus className="h-4 w-4" />
          </Button>
        )}
      </div>

      <div
        ref={setNodeRef}
        className={cn(
          'flex-1 rounded-xl p-2 transition-colors duration-200 min-h-[200px]',
          isOver && statusConfig[status].bgColor,
          isOver && 'ring-2 ring-primary/20'
        )}
      >
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          <div className="space-y-2.5">
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onEdit={onEditTask}
                onDelete={onDeleteTask}
              />
            ))}
          </div>
        </SortableContext>

        {tasks.length === 0 && (
          <div className="flex items-center justify-center h-32 border-2 border-dashed border-border/50 rounded-lg">
            <p className="text-sm text-muted-foreground">Aucune tâche</p>
          </div>
        )}
      </div>
    </div>
  );
}
