import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { api, TodoItem } from '../../../lib/api';
import styles from './mobile.module.css';

const MobileTodoModule: React.FC = () => {
  const { user, token } = useAuth();
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [title, setTitle] = useState('');
  const canEdit = useMemo(() => user?.role === 'EDITOR' || user?.role === 'ADMIN', [user]);

  const load = async () => {
    if (!token) return;
    setTodos(await api.getTodos(token));
  };

  useEffect(() => {
    void load();
  }, [token]);

  const addTodo = async () => {
    if (!token || !title.trim()) return;
    await api.createTodo(token, title.trim());
    setTitle('');
    await load();
  };

  const toggle = async (todo: TodoItem) => {
    if (!token || !canEdit) return;
    await api.updateTodo(token, todo.id, { completed: !todo.completed });
    await load();
  };

  const remove = async (todoId: string) => {
    if (!token || !canEdit) return;
    await api.deleteTodo(token, todoId);
    await load();
  };

  return (
    <section className={styles.wrapper}>
      <h2>Todo Module (Mobile)</h2>
      {canEdit && (
        <div className={styles.inputRow}>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New todo" />
          <button onClick={addTodo}>Add</button>
        </div>
      )}

      {todos.map((todo) => (
        <article key={todo.id} className={styles.todoCard}>
          <label>
            <input
              type="checkbox"
              checked={todo.completed}
              disabled={!canEdit}
              onChange={() => toggle(todo)}
            />{' '}
            <span className={todo.completed ? styles.titleDone : undefined}>{todo.title}</span>
          </label>
          {canEdit && <button onClick={() => remove(todo.id)}>Delete</button>}
        </article>
      ))}
    </section>
  );
};

export default MobileTodoModule;
