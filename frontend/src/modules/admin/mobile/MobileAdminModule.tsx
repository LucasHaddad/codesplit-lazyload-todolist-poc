import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { api, TodoItem } from '../../../lib/api';
import styles from './mobile.module.css';

interface ManagedUser {
  id: string;
  email: string;
  role: 'READER' | 'EDITOR' | 'ADMIN';
}

const roles: ManagedUser['role'][] = ['READER', 'EDITOR', 'ADMIN'];

const MobileAdminModule: React.FC = () => {
  const { token } = useAuth();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [todos, setTodos] = useState<TodoItem[]>([]);

  const load = async () => {
    if (!token) return;
    const usersPage = await api.getUsers(token);
    setUsers(usersPage.items as ManagedUser[]);
    setTodos(await api.getTodos(token, true));
  };

  useEffect(() => {
    void load();
  }, [token]);

  const updateRole = async (userId: string, role: ManagedUser['role']) => {
    if (!token) return;
    await api.updateRole(token, userId, role);
    await load();
  };

  const pruneTodo = async (todoId: string) => {
    if (!token) return;
    await api.deleteAnyTodo(token, todoId);
    setTodos((prev) => prev.filter((todo) => todo.id !== todoId));
  };

  return (
    <section className={styles.wrapper}>
      <h2>Admin Panel (Mobile)</h2>
      {users.map((user) => (
        <article key={user.id} className={styles.userCard}>
          <strong>{user.email}</strong>
          <select value={user.role} onChange={(e) => updateRole(user.id, e.target.value as ManagedUser['role'])}>
            {roles.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </article>
      ))}
      {todos.map((todo) => (
        <article key={todo.id} className={styles.userCard}>
          <strong>{todo.title}</strong>
          <small>{todo.user?.email ?? todo.userId}</small>
          <button onClick={() => pruneTodo(todo.id)}>Prune Todo</button>
        </article>
      ))}
    </section>
  );
};

export default MobileAdminModule;
