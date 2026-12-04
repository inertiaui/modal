import { ElementType, ReactNode } from 'react';
import { ReloadOptions } from '../../common';
export interface WhenVisibleProps {
    children: ReactNode | ((props: {
        fetching: boolean;
    }) => ReactNode);
    fallback?: ReactNode | (() => ReactNode);
    data?: string | string[];
    params?: ReloadOptions;
    buffer?: number;
    as?: ElementType;
    always?: boolean;
}
/**
 * Inertia's WhenVisible, reloading the props of the modal it renders in. Outside
 * a modal, it is Inertia's own.
 */
declare function WhenVisible(props: WhenVisibleProps): import("react/jsx-runtime").JSX.Element;
declare namespace WhenVisible {
    var displayName: string;
}
export default WhenVisible;
