import { render, type RenderOptions, type RenderResult } from "@testing-library/react";
import type { User } from "firebase/auth";
import type { ReactElement, ReactNode } from "react";
import QueryProvider from "../provider/query.provider";
import TestRouterProvider from "../provider/router.provider";
export interface CustomRenderOptions extends Omit<RenderOptions, "wrapper"> {
  initialPath?: string;
  authUser?: User | null;
  authLoading?: boolean;
  withRouter?: boolean;
}
interface WrapperProps {
  children: ReactNode;
}
export function customRender(
  ui: ReactElement,
  options: CustomRenderOptions = {},
): RenderResult {
  const {
    initialPath = "/",
    authUser = null,
    authLoading = false,
    withRouter: withRouterOption,
    ...renderOptions
  } = options;
  const withRouter =
    withRouterOption ??
    (options.initialPath !== undefined ||
      options.authUser !== undefined ||
      options.authLoading !== undefined);
  function TestWrapper({ children }: WrapperProps): ReactElement {
    return (
      <QueryProvider>
        {withRouter ? (
          <TestRouterProvider
            initialPath={initialPath}
            authUser={authUser}
            authLoading={authLoading}
          >
            {children}
          </TestRouterProvider>
        ) : (
          children
        )}
      </QueryProvider>
    );
  }
  return render(ui, {
    wrapper: TestWrapper,
    ...renderOptions,
  });
}
export * from "@testing-library/react";
export { customRender as render };