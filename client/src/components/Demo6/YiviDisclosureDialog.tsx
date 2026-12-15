import React, { useEffect, useId, useRef } from 'react';
import { Button, Heading, ModalDialog, OrderedList, Paragraph } from '@amsterdam/design-system-react';
import createIrmaSession, { isMobile } from '@services/createIrmaSession';
import reduceIRMAResult from '@services/reduceIRMAResult';
import { useContent, useCurrentLanguage } from '@services/ContentProvider';

export const YIVI_ELEMENT_ID = 'demo6-yivi';

export type DisclosedAttributes = { [attribute: string]: string | undefined };
export type DisclosureFailure = 'cancelled' | 'error';

interface IProps {
    /** Opens the dialog and starts a Yivi session; closing it aborts the session. */
    open: boolean;
    /** Server route that starts the disclosure session, for example `demos/demo6/registration`. */
    sessionPath: string;
    useDemoCredentials: boolean;
    /** Explains what the user is about to share. */
    shareStep: string;
    onResult: (attributes: DisclosedAttributes) => void;
    onFailure: (failure: DisclosureFailure) => void;
    /** Called when the dialog closes, whatever the reason. */
    onClose: () => void;
}

const YiviDisclosureDialog: React.FC<IProps> = ({
    open,
    sessionPath,
    useDemoCredentials,
    shareStep,
    onResult,
    onFailure,
    onClose
}) => {
    const content = useContent();
    const language = useCurrentLanguage();
    const headingId = useId();

    // The session effect must only restart when a session is opened, not when the
    // parent passes new callback instances.
    const callbacks = useRef({ onResult, onFailure });
    callbacks.current = { onResult, onFailure };

    useEffect(() => {
        if (!open) {
            return;
        }

        let active = true;
        let failure: DisclosureFailure | undefined;

        // yivi-web only shows an animation for these states (in its minimal mode), so
        // the session is ended and the page explains what happened instead.
        const endSession = (reason: DisclosureFailure) => () => {
            failure = reason;
            // Not from within the state change itself: let the state machine finish it first.
            Promise.resolve()
                .then(() => session.abort())
                .catch(() => undefined);
        };

        const session = createIrmaSession(
            sessionPath,
            YIVI_ELEMENT_ID,
            { demo: useDemoCredentials },
            {
                // IrmaAbortOnCancel (see createIrmaSession) ends a cancelled session.
                Cancelled: () => {
                    failure = 'cancelled';
                },
                TimedOut: endSession('cancelled'),
                Error: endSession('error')
            },
            false,
            language
        );

        session
            .start()
            .then((result: { disclosed: Parameters<typeof reduceIRMAResult>[0] }) => {
                if (active) {
                    callbacks.current.onResult(reduceIRMAResult(result.disclosed));
                }
            })
            .catch(() => {
                // Closing the dialog aborts the session as well; that is not a failure.
                if (active && failure) {
                    callbacks.current.onFailure(failure);
                }
            });

        return () => {
            active = false;
            Promise.resolve(session.abort()).catch(() => undefined);
        };
    }, [open, sessionPath, useDemoCredentials, language]);

    return (
        <ModalDialog aria-labelledby={headingId} data-testid="yiviDialog" onClose={onClose} open={open}>
            <ModalDialog.Header closeButtonAccessibleName={content.demo6.dialog.close}>
                <Heading id={headingId} level={2}>
                    {content.demo6.dialog.heading}
                </Heading>
            </ModalDialog.Header>
            <ModalDialog.Body>
                <Paragraph className="ams-mb-s">{content.demo6.dialog.intro}</Paragraph>
                <OrderedList className="ams-mb-l">
                    <OrderedList.Item>
                        {isMobile() ? content.demo6.dialog.openApp : content.demo6.dialog.scan}
                    </OrderedList.Item>
                    <OrderedList.Item>{shareStep}</OrderedList.Item>
                </OrderedList>
                <div className="demo6-yivi-qr" id={YIVI_ELEMENT_ID} />
            </ModalDialog.Body>
            <ModalDialog.Footer>
                <Button onClick={onClose} type="button" variant="secondary">
                    {content.demo6.dialog.cancel}
                </Button>
            </ModalDialog.Footer>
        </ModalDialog>
    );
};

export default YiviDisclosureDialog;
