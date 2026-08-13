import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { api, TodoItem } from '../../../lib/api';
import styles from './desktop.module.css';

const DesktopTodoModule: React.FC = () => {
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

  const updateTitle = async (todo: TodoItem, nextTitle: string) => {
    if (!token || !canEdit || !nextTitle.trim()) return;
    await api.updateTodo(token, todo.id, { title: nextTitle.trim() });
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
      <h2>Todo Module (Desktop)</h2>
      {canEdit && (
        <div className={styles.inputRow}>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Create a todo" />
          <button onClick={addTodo}>Create</button>
        </div>
      )}
      {todos.map((todo) => (
        <div className={styles.todoRow} key={todo.id}>
          <input
            type="checkbox"
            checked={todo.completed}
            disabled={!canEdit}
            onChange={() => toggle(todo)}
          />
          <input
            value={todo.title}
            onChange={(e) => {
              setTodos((prev) => prev.map((t) => (t.id === todo.id ? { ...t, title: e.target.value } : t)));
            }}
            onBlur={(e) => updateTitle(todo, e.target.value)}
            className={todo.completed ? styles.done : undefined}
            readOnly={!canEdit}
          />
          <small>{todo.user?.email ?? 'you'}</small>
          {canEdit && <button onClick={() => remove(todo.id)}>Delete</button>}
        </div>
      ))}
    </section>
  );
};

export default DesktopTodoModule;
