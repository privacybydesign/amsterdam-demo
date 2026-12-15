import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
    Grid,
    Heading,
    LinkList,
    Page,
    PageFooter,
    PageHeader,
    Paragraph,
    SkipLink,
    StandaloneLink
} from '@amsterdam/design-system-react';
import '@amsterdam/design-system-assets/font/index.css';
import '@amsterdam/design-system-tokens/dist/index.css';
import '@amsterdam/design-system-css/dist/index.css';
import './Demo6.css';
import { Language, useContent, useCurrentLanguage, useSwichLanguage } from '@services/ContentProvider';
import { isInternalLink, LinkButton, RouterLink } from './InlineText';
import { demo6Paths } from './paths';
import { IAccount } from './types';

export const MAIN_ID = 'inhoud';

interface IProps {
    children?: React.ReactNode;
    /** Set when the user is logged in: the header then shows the menu of the account. */
    account: IAccount | null;
    onLogOut: () => void;
}

// The page chrome of demo 6: header, main area and footer of the Amsterdam Design System.
const Demo6Layout: React.FC<IProps> = ({ children, account, onLogOut }) => {
    const content = useContent();
    const language = useCurrentLanguage();
    const switchLanguage = useSwichLanguage();
    const { menu, footer } = content.demo6;
    const { pathname } = useLocation();
    const [menuOpen, setMenuOpen] = useState(false);

    // Following a link in the menu closes it.
    useEffect(() => {
        setMenuOpen(false);
    }, [pathname]);

    useEffect(() => {
        const previousTitle = document.title;
        document.title = content.demo6.pageTitle;
        // The design system styles the page through a class on the body.
        document.body.classList.add('ams-body');

        return () => {
            document.title = previousTitle;
            document.body.classList.remove('ams-body');
        };
    }, [content]);

    return (
        <Page>
            <SkipLink href={`#${MAIN_ID}`}>{content.demo6.skipLink}</SkipLink>
            <PageHeader
                brandName={content.demo6.brandName}
                logoBrand={language === Language.EN ? 'amsterdam-english' : 'amsterdam'}
                logoLink="/"
                logoLinkComponent={RouterLink}
                logoLinkTitle={menu.logoLinkTitle}
                menuItems={[
                    ...(account
                        ? [
                              <PageHeader.MenuLink
                                  data-testid="accountLink"
                                  href={demo6Paths.portfolio}
                                  key="portfolio"
                                  linkComponent={RouterLink}
                              >
                                  <span className="demo6-account-name">{account.email || menu.portfolio}</span>
                              </PageHeader.MenuLink>,
                              <PageHeader.MenuLink
                                  data-testid="offerLink"
                                  href={demo6Paths.offer}
                                  key="offer"
                                  linkComponent={RouterLink}
                              >
                                  {menu.offer}
                              </PageHeader.MenuLink>,
                              <PageHeader.MenuLink
                                  data-testid="logOutButton"
                                  key="logOut"
                                  linkComponent={LinkButton}
                                  onClick={onLogOut}
                              >
                                  {menu.logOut}
                              </PageHeader.MenuLink>
                          ]
                        : []),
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
            >
                {/* A narrow window has no room for the menu of the account in the header itself. */}
                {account && (
                    <Grid paddingBottom="large">
                        <PageHeader.GridCellNarrowWindowOnly span="all">
                            <LinkList>
                                <LinkList.Link href={demo6Paths.portfolio} linkComponent={RouterLink}>
                                    <span className="demo6-account-name">{account.email || menu.portfolio}</span>
                                </LinkList.Link>
                                <LinkList.Link href={demo6Paths.offer} linkComponent={RouterLink}>
                                    {menu.offer}
                                </LinkList.Link>
                                <LinkList.Link linkComponent={LinkButton} onClick={onLogOut}>
                                    {menu.logOut}
                                </LinkList.Link>
                            </LinkList>
                        </PageHeader.GridCellNarrowWindowOnly>
                    </Grid>
                )}
            </PageHeader>
            <main id={MAIN_ID}>{children}</main>
            <PageFooter>
                <PageFooter.Spotlight>
                    <Grid paddingVertical="x-large">
                        <Grid.Cell className="ams-prose" span={{ narrow: 4, medium: 6, wide: 6 }}>
                            <Heading color="inverse" level={2}>
                                {footer.contactHeading}
                            </Heading>
                            <Paragraph color="inverse">{footer.contactBody}</Paragraph>
                            <StandaloneLink color="inverse" href={footer.contactUrl}>
                                {footer.contactLink}
                            </StandaloneLink>
                        </Grid.Cell>
                    </Grid>
                </PageFooter.Spotlight>
                <PageFooter.Menu heading={footer.menuHeading}>
                    {footer.menu.map(({ label, href }) => (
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
        </Page>
    );
};

export default Demo6Layout;
