import React, { forwardRef, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Page, PageFooter, PageHeader, SkipLink } from '@amsterdam/design-system-react';
import '@amsterdam/design-system-assets/font/index.css';
import '@amsterdam/design-system-tokens/dist/index.css';
import '@amsterdam/design-system-css/dist/index.css';
import './Demo7.css';
import { isInternalLink, RouterLink } from '@components/Demo6/InlineText';
import { Language, useContent, useCurrentLanguage, useSwichLanguage } from '@services/ContentProvider';
import { DEMO7_PATH } from './paths';

export const MAIN_ID = 'inhoud';

// A button that looks like a link, for actions that are styled as links in the design.
export const LinkButton = forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
    ({ className, ...rest }, ref) => (
        <button {...rest} className={`${className ?? ''} demo7-link-button`} ref={ref} type="button" />
    )
);
LinkButton.displayName = 'LinkButton';

interface IProps {
    children?: React.ReactNode;
    /** The screen of the presenter leaves out the footer: it is shown to a room. */
    footer?: boolean;
}

// The page chrome of demo 7: header, main area and footer of the Amsterdam Design System.
const Demo7Layout: React.FC<IProps> = ({ children, footer = true }) => {
    const content = useContent();
    const language = useCurrentLanguage();
    const switchLanguage = useSwichLanguage();
    const { menu, footerMenu } = content.demo7;
    const { pathname } = useLocation();
    const [menuOpen, setMenuOpen] = useState(false);

    // Following a link in the menu closes it.
    useEffect(() => {
        setMenuOpen(false);
    }, [pathname]);

    useEffect(() => {
        const previousTitle = document.title;
        document.title = content.demo7.pageTitle;
        // The design system styles the page through a class on the body.
        document.body.classList.add('ams-body');

        return () => {
            document.title = previousTitle;
            document.body.classList.remove('ams-body');
        };
    }, [content]);

    return (
        <Page>
            <SkipLink href={`#${MAIN_ID}`}>{content.demo7.skipLink}</SkipLink>
            <PageHeader
                brandName={content.demo7.brandName}
                logoBrand={language === Language.EN ? 'amsterdam-english' : 'amsterdam'}
                logoLink="/"
                logoLinkComponent={RouterLink}
                logoLinkTitle={menu.logoLinkTitle}
                menuItems={[
                    <PageHeader.MenuLink fixed href={DEMO7_PATH} key="start" linkComponent={RouterLink}>
                        {menu.newPoll}
                    </PageHeader.MenuLink>,
                    <PageHeader.MenuLink fixed href="/" key="demos" linkComponent={RouterLink}>
                        {menu.allDemos}
                    </PageHeader.MenuLink>,
                    // Switching language reloads the page, so it is a button and not a link.
                    <PageHeader.MenuLink
                        fixed
                        key="language"
                        lang={language === Language.EN ? Language.NL : Language.EN}
                        linkComponent={LinkButton}
                        onClick={() => switchLanguage(language === Language.EN ? Language.NL : Language.EN)}
                    >
                        {menu.switchLanguage}
                    </PageHeader.MenuLink>
                ]}
                menuButtonText={menu.button}
                menuButtonTextForHide={menu.hide}
                menuButtonTextForShow={menu.show}
                navigationLabel={menu.navigationLabel}
                noMenuButtonOnWideWindow
                onOpenChange={setMenuOpen}
                open={menuOpen}
            />
            <main id={MAIN_ID}>{children}</main>
            {footer && (
                <PageFooter>
                    <PageFooter.Menu heading={footerMenu.heading}>
                        {footerMenu.links.map(({ label, href }) => (
                            <PageFooter.MenuLink
                                href={href}
                                key={href}
                                linkComponent={isInternalLink(href) ? RouterLink : undefined}
                            >
                                {label}
                            </PageFooter.MenuLink>
                        ))}
                    </PageFooter.Menu>
                </PageFooter>
            )}
        </Page>
    );
};

export default Demo7Layout;
