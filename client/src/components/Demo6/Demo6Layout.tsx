import React, { useEffect } from 'react';
import {
    Grid,
    Heading,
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

export const MAIN_ID = 'inhoud';

interface IProps {
    children?: React.ReactNode;
}

// The page chrome of demo 6: header, main area and footer of the Amsterdam Design System.
const Demo6Layout: React.FC<IProps> = ({ children }) => {
    const content = useContent();
    const language = useCurrentLanguage();
    const switchLanguage = useSwichLanguage();
    const { menu, footer } = content.demo6;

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
                navigationLabel={menu.navigationLabel}
            />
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
