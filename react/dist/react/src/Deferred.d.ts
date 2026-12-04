import { ReactNode } from 'react';
export interface DeferredProps {
    data: string | string[];
    children: ReactNode | ((props: {
        reloading: boolean;
    }) => ReactNode);
    fallback?: ReactNode | (() => ReactNode);
    rescue?: ReactNode | ((props: {
        reloading: boolean;
    }) => ReactNode);
}
/**
 * Read a prop with a dot notation path, such as 'user.address'.
 */
export declare function readProp(props: Record<string, unknown>, path: string): unknown;
/**
 * Inertia's Deferred, reading the props of the modal it renders in. Outside a
 * modal, it is Inertia's own.
 */
declare function Deferred(props: DeferredProps): import("react/jsx-runtime").JSX.Element;
declare namespace Deferred {
    var displayName: string;
}
export default Deferred;
