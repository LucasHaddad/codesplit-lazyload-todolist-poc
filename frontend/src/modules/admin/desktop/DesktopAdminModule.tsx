import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { api, TodoItem } from '../../../lib/api';
import styles from './desktop.module.css';

interface ManagedUser {
  id: string;
  email: string;
  role: 'READER' | 'EDITOR' | 'ADMIN';
}

const roles: ManagedUser['role'][] = ['READER', 'EDITOR', 'ADMIN'];

const DesktopAdminModule: React.FC = () => {
  const { token } = useAuth();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [viewAllTodos, setViewAllTodos] = useState(false);
  const [allTodos, setAllTodos] = useState<TodoItem[]>([]);

  const load = async () => {
    if (!token) return;
    const usersPage = await api.getUsers(token);
    setUsers(usersPage.items as ManagedUser[]);
  };

  useEffect(() => {
    void load();
  }, [token]);

  useEffect(() => {
    const loadAllTodos = async () => {
      if (!token || !viewAllTodos) {
        setAllTodos([]);
        return;
      }

      setAllTodos(await api.getTodos(token, true));
    };

    void loadAllTodos();
  }, [token, viewAllTodos]);

  const updateRole = async (userId: string, role: ManagedUser['role']) => {
    if (!token) return;
    await api.updateRole(token, userId, role);
    await load();
  };

  const pruneTodo = async (todoId: string) => {
    if (!token) return;
    await api.deleteAnyTodo(token, todoId);
    setAllTodos((prev) => prev.filter((todo) => todo.id !== todoId));
  };

  return (
    <section className={styles.wrapper}>
      <h2>Admin Panel (Desktop)</h2>
      <label>
        <input
          type="checkbox"
          checked={viewAllTodos}
          onChange={(e) => setViewAllTodos(e.target.checked)}
        />
        Enable all-user todo view in reader/editor module via query
      </label>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Email</th>
            <th>Role</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id}>
              <td>{user.email}</td>
              <td>
                <select
                  value={user.role}
                  onChange={(e) => updateRole(user.id, e.target.value as ManagedUser['role'])}
                >
                  {roles.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {viewAllTodos && (
        <>
          <h3>All User Todos</h3>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Owner</th>
                <th>Title</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {allTodos.map((todo) => (
                <tr key={todo.id}>
                  <td>{todo.user?.email ?? todo.userId}</td>
                  <td>{todo.title}</td>
                  <td>{todo.completed ? 'Done' : 'Open'}</td>
                  <td>
                    <button onClick={() => pruneTodo(todo.id)}>Prune</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
};

export default DesktopAdminModule;
