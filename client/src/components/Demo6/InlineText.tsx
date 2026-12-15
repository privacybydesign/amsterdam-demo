import React, { forwardRef } from 'react';
import { Link as RouterDomLink } from 'react-router-dom';
import { Link } from '@amsterdam/design-system-react';

export const isInternalLink = (href: string): boolean => href.startsWith('/');

// The design system components pass an `href`; react-router's Link expects `to`.
export const RouterLink = forwardRef<HTMLAnchorElement, React.AnchorHTMLAttributes<HTMLAnchorElement>>(
    ({ href = '/', ...rest }, ref) => <RouterDomLink ref={ref} to={href} {...rest} />
);
RouterLink.displayName = 'RouterLink';

// A button that looks like a link, for actions that are styled as links in the design.
export const LinkButton = forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
    ({ className, ...rest }, ref) => (
        <button {...rest} className={`${className ?? ''} demo6-link-button`} ref={ref} type="button" />
    )
);
LinkButton.displayName = 'LinkButton';

const LINK = /(\[[^\]]+\]\([^)]+\))/;
const LINK_PARTS = /^\[([^\]]+)\]\(([^)]+)\)$/;

interface IProps {
    text: string;
}

// Renders a content string, turning [label](url) into design system links.
const InlineText: React.FC<IProps> = ({ text }) => (
    <>
        {text.split(LINK).map((part, index) => {
            const link = part.match(LINK_PARTS);
            if (!link) {
                return <React.Fragment key={index}>{part}</React.Fragment>;
            }

            const [, label, href] = link;
            return (
                <Link key={index} href={href} linkComponent={isInternalLink(href) ? RouterLink : undefined}>
                    {label}
                </Link>
            );
        })}
    </>
);

export default InlineText;
