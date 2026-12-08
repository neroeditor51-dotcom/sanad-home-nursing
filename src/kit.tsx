import React, { createContext, useContext, useEffect, useState } from 'react';

/**
 * Standalone replacement for the hosted page kit: a hash router, a link set,
 * local state, and the page shell. Same component names the screens already use.
 */

type RouterValue = { path: string; go: (to: string) => void };

const RouterContext = createContext<RouterValue>({ path: '/', go: () => {} });

function readPath(): string {
    const hash = window.location.hash;
    if (hash.startsWith('#/')) return hash.slice(1) || '/';
    return '/';
}

export function FileRouter({ children }: { children: React.ReactNode }) {
    const [path, setPath] = useState<string>(readPath);

    useEffect(() => {
        if (!window.location.hash) window.history.replaceState(null, '', '#/');
        const onHash = () => setPath(readPath());
        window.addEventListener('hashchange', onHash);
        return () => window.removeEventListener('hashchange', onHash);
    }, []);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [path]);

    const go = (to: string) => {
        window.location.hash = to.startsWith('/') ? `#${to}` : `#/${to}`;
    };

    return <RouterContext.Provider value={{ path, go }}>{children}</RouterContext.Provider>;
}

export function useLocation(): { pathname: string; hash: string; search: string } {
    const { path } = useContext(RouterContext);
    return { pathname: path, hash: `#${path}`, search: '' };
}

export function useNavigate(): (to: string) => void {
    return useContext(RouterContext).go;
}

type LinkProps = {
    to: string;
    children?: React.ReactNode;
    className?: string;
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>;

export function Link({ to, children, className, onClick, ...rest }: LinkProps) {
    const go = useNavigate();
    return (
        <a
            href={`#${to}`}
            className={className}
            onClick={(event) => {
                onClick?.(event);
                if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                go(to);
            }}
            {...rest}
        >
            {children}
        </a>
    );
}

export function NavLink({ to, end, children, className, ...rest }: LinkProps & { end?: boolean }) {
    const { path } = useContext(RouterContext);
    const active = end ? path === to : path === to || path.startsWith(`${to}/`);
    return (
        <Link to={to} className={className} aria-current={active ? 'page' : undefined} {...rest}>
            {children}
        </Link>
    );
}

type RouteProps = { path: string; element: React.ReactNode };

export function Route(_props: RouteProps): null {
    return null;
}

export function Routes({ children }: { children: React.ReactNode }) {
    const { path } = useContext(RouterContext);
    let match: React.ReactNode = null;
    React.Children.forEach(children, (child) => {
        if (match !== null || !React.isValidElement<RouteProps>(child)) return;
        const target = child.props.path;
        const hit = target === '/' ? path === '/' : path === target || path.startsWith(`${target}/`);
        if (hit) match = child.props.element;
    });
    return <>{match}</>;
}

export function useLocalState<T>(
    key: string,
    initial: T,
): [T, (value: T) => void, { ready: boolean; message?: string }] {
    const [value, setValue] = useState<T>(initial);
    const [status, setStatus] = useState<{ ready: boolean; message?: string }>({ ready: false });

    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(key);
            if (raw) setValue(JSON.parse(raw) as T);
            setStatus({ ready: true });
        } catch {
            setStatus({ ready: false, message: 'local storage is blocked in this browser' });
        }
    }, [key]);

    const set = (next: T) => {
        setValue(next);
        try {
            window.localStorage.setItem(key, JSON.stringify(next));
        } catch {
            /* the session copy stays authoritative */
        }
    };

    return [value, set, status];
}

export function FileCard({ children, lang, dir }: { children: React.ReactNode; lang?: string; dir?: string }) {
    return (
        <div className="file-card" lang={lang} dir={dir}>
            {children}
        </div>
    );
}

export function Header({
    title,
    fact,
    factKnown,
    intro,
}: {
    title: string;
    fact?: string;
    factKnown?: boolean;
    intro?: string;
}) {
    return (
        <header className="file-header">
            <h1 className="file-heading">{title}</h1>
            {fact ? <p className={factKnown ? 'file-fact is-known' : 'file-fact'}>{fact}</p> : null}
            {intro ? <p className="file-intro">{intro}</p> : null}
        </header>
    );
}

export function Closing({ children }: { children: React.ReactNode }) {
    return <footer className="file-closing">{children}</footer>;
}
