import type { RenderOptions } from "@testing-library/react";
import type { ReactNode, ReactElement } from "react";
import type { User } from "firebase/auth";
export interface TestAuthContext {
  readonly authUser: User | null;
  readonly authLoading: boolean;
}
export interface CustomRenderOptions extends Omit<RenderOptions, "wrapper">, TestAuthContext {
  readonly initialPath?: string;
}
export interface TestProviderProps {
  readonly children: ReactNode;
}
export interface TestRenderInvocation {
  readonly ui: ReactElement;
  readonly options?: CustomRenderOptions;
}
export function createTestAuthContext(
  overrides: Partial<TestAuthContext> = {},
): TestAuthContext {
  return {
    authUser: overrides.authUser ?? null,
    authLoading: overrides.authLoading ?? false,
  };
}