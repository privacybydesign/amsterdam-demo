import React, { useEffect, useId, useRef } from 'react';
import { Button, Heading, ModalDialog, OrderedList, Paragraph } from '@amsterdam/design-system-react';
import { isMobile } from '@services/createIrmaSession';
import { useContent, useCurrentLanguage } from '@services/ContentProvider';
import createPollSession from './createPollSession';
import { ISessionOutcome, SessionFailure, SessionKind } from './types';

export const YIVI_ELEMENT_ID = 'demo7-yivi';

interface IProps {
    /** Opens the dialog and starts a Yivi session; closing it ends the session in this browser. */
    open: boolean;
    pollId: string;
    kind: SessionKind;
    /** The option to vote for; only for a vote. */
    option?: number;
    heading: string;
    intro: string;
    /** What the user does in the Yivi app. */
    appStep: string;
    onStarted: (sessionId: string) => void;
    onOutcome: (outcome: ISessionOutcome) => void;
    onFailure: (failure: SessionFailure) => void;
    /** Called when the dialog closes, whatever the reason. */
    onClose: () => void;
}

// The dialog in which a voter gets their voting card or signs their vote.
const PollSessionDialog: React.FC<IProps> = ({
    open,
    pollId,
    kind,
    option,
    heading,
    intro,
    appStep,
    onStarted,
    onOutcome,
    onFailure,
    onClose
}) => {
    const { dialog } = useContent().demo7;
    const language = useCurrentLanguage();
    const headingId = useId();

    // The session effect must only restart when a session is opened, not when the
    // parent passes new callback instances.
    const callbacks = useRef({ onStarted, onOutcome, onFailure });
    callbacks.current = { onStarted, onOutcome, onFailure };

    useEffect(() => {
        if (!open) {
            return;
        }

        let active = true;
        let failure: SessionFailure | undefined;
        let session: { abort: () => unknown } | undefined;

        const abort = () =>
            Promise.resolve()
                .then(() => session?.abort())
                .catch(() => undefined);

        // yivi-web only shows an animation for these states (in its minimal mode), so
        // the session is ended and the page explains what happened instead.
        const endSession = (reason: SessionFailure) => () => {
            failure = reason;
            // Not from within the state change itself: let the state machine finish it first.
            abort();
        };

        createPollSession({
            pollId,
            kind,
            option,
            elementId: YIVI_ELEMENT_ID,
            language,
            callBackMapping: {
                // IrmaAbortOnCancel (see createIrmaSession) ends a cancelled session.
                Cancelled: () => {
                    failure = 'cancelled';
                },
                TimedOut: endSession('cancelled'),
                Error: endSession('error')
            },
            onStarted: sessionId => {
                if (active) {
                    callbacks.current.onStarted(sessionId);
                }
            }
        })
            .then(created => {
                session = created;
                if (!active) {
                    return undefined;
                }
                return created.start();
            })
            .then((outcome: ISessionOutcome | undefined) => {
                if (active && outcome) {
                    callbacks.current.onOutcome(outcome);
                }
            })
            .catch(() => {
                // Closing the dialog aborts the session as well; that is not a failure.
                // A session that could not even be created is one.
                const reason = failure ?? (session ? undefined : 'error');
                if (active && reason) {
                    callbacks.current.onFailure(reason);
                }
            });

        return () => {
            active = false;
            abort();
        };
    }, [open, pollId, kind, option, language]);

    return (
        <ModalDialog aria-labelledby={headingId} data-testid="yiviDialog" onClose={onClose} open={open}>
            <ModalDialog.Header closeButtonAccessibleName={dialog.close}>
                <Heading id={headingId} level={2}>
                    {heading}
                </Heading>
            </ModalDialog.Header>
            <ModalDialog.Body>
                <Paragraph className="ams-mb-s">{intro}</Paragraph>
                <OrderedList className="ams-mb-l">
                    <OrderedList.Item>{isMobile() ? dialog.openApp : dialog.scan}</OrderedList.Item>
                    <OrderedList.Item>{appStep}</OrderedList.Item>
                    {isMobile() && <OrderedList.Item>{dialog.comeBack}</OrderedList.Item>}
                </OrderedList>
                <div className={`demo7-yivi-qr${isMobile() ? ' demo7-yivi-qr--button' : ''}`} id={YIVI_ELEMENT_ID} />
            </ModalDialog.Body>
            <ModalDialog.Footer>
                <Button onClick={onClose} type="button" variant="secondary">
                    {dialog.cancel}
                </Button>
            </ModalDialog.Footer>
        </ModalDialog>
    );
};

export default PollSessionDialog;
