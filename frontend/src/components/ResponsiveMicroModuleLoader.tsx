import React, { Suspense, lazy, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { DeviceTarget, RESPONSIVE_MODULE_REGISTRY } from '../modules/registry';

interface Props {
  moduleId: string;
}

export const ResponsiveMicroModuleLoader: React.FC<Props> = ({ moduleId }) => {
  const { user } = useAuth();
  const isMobile = useMediaQuery('(max-width: 768px)');
  const device: DeviceTarget = isMobile ? 'mobile' : 'desktop';

  const config = RESPONSIVE_MODULE_REGISTRY[moduleId];
  if (!config) {
    return <div className="panel">Module not found.</div>;
  }

  const hasAccess = !!user && config.allowedRoles.includes(user.role);
  if (!hasAccess) {
    return <div className="panel denied">Access denied: missing permission.</div>;
  }

  const importFn = config.variants[device];
  const LazyComponent = useMemo(() => lazy(importFn), [importFn]);

  return (
    <Suspense fallback={<div className="panel">Loading UI chunk...</div>}>
      <LazyComponent />
    </Suspense>
  );
};
