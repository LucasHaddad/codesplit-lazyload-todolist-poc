import { ComponentType } from 'react';
import { Role } from '../types/auth';

export type DeviceTarget = 'mobile' | 'desktop';

export interface ResponsiveMicroModule {
  id: string;
  allowedRoles: Role[];
  variants: Record<DeviceTarget, () => Promise<{ default: ComponentType }>>;
}

export const RESPONSIVE_MODULE_REGISTRY: Record<string, ResponsiveMicroModule> = {
  'todo-module': {
    id: 'todo-module',
    allowedRoles: ['READER', 'EDITOR', 'ADMIN'],
    variants: {
      mobile: () => import('./todo/mobile/MobileTodoModule'),
      desktop: () => import('./todo/desktop/DesktopTodoModule'),
    },
  },
  'admin-panel': {
    id: 'admin-panel',
    allowedRoles: ['ADMIN'],
    variants: {
      mobile: () => import('./admin/mobile/MobileAdminModule'),
      desktop: () => import('./admin/desktop/DesktopAdminModule'),
    },
  },
};
