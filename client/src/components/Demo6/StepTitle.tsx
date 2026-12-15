import React from 'react';
import { Heading, HeadingProps } from '@amsterdam/design-system-react';

export const STEP_TITLE_ID = 'demo6-title';

interface IProps {
    children: string;
    size?: HeadingProps['size'];
}

// The page title of a step. It can receive focus, so that keyboard and screen
// reader users land on the new content when the demo moves to another step.
const StepTitle: React.FC<IProps> = ({ children, size }) => (
    <Heading className="demo6-title" id={STEP_TITLE_ID} level={1} size={size} tabIndex={-1}>
        {children}
    </Heading>
);

export default StepTitle;
