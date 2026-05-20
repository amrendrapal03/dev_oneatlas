import type {
  AppRouteConfig,
  GeneratedFile,
} from '../../shared/types/generation.types';

export const generateLayouts = (
  routeConfig: AppRouteConfig,
  appName: string,
): GeneratedFile[] => {
  return [];
};

export const layoutGenerator = {
  generate: generateLayouts,
};

export default layoutGenerator;
