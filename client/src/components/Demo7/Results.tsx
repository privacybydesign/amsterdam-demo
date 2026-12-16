import React, { useEffect, useState } from 'react';
import { useContent } from '@services/ContentProvider';
import { insertInPlaceholders } from '@services/content-helpers';
import { IPoll } from './types';

interface IProps {
    poll: IPoll;
    /** The option this browser voted for, which gets a mark. */
    ownOption?: number;
    /** Larger type and thicker bars, for the screen of the presenter. */
    large?: boolean;
}

/**
 * The share of every option as a whole percentage. The shares add up to 100:
 * the points that rounding down leaves over go to the options that were
 * rounded down the most (the first one when they are equal).
 */
export const shares = (votes: number[]): number[] => {
    const total = votes.reduce((sum, count) => sum + count, 0);
    if (total === 0) {
        return votes.map(() => 0);
    }
    const exact = votes.map(count => (count / total) * 100);
    const rounded = exact.map(Math.floor);
    const left = 100 - rounded.reduce((sum, value) => sum + value, 0);
    exact
        .map((value, index) => ({ index, rest: value - Math.floor(value) }))
        .sort((a, b) => b.rest - a.rest || a.index - b.index)
        .slice(0, left)
        .forEach(({ index }) => {
            rounded[index] += 1;
        });
    return rounded;
};

// The result of a poll: per option a bar for its share of the votes. Every
// option keeps its place, so the list does not jump while votes come in. The
// counts and shares are in the text as well: nothing depends on the bars alone.
// It is only shown once the result is revealed.
const Results: React.FC<IProps> = ({ poll, ownOption, large }) => {
    const { results } = useContent().demo7;
    const percentages = shares(poll.options.map(option => option.votes ?? 0));

    // The bars grow from nothing when the result appears.
    const [grown, setGrown] = useState(false);
    useEffect(() => {
        const frame = requestAnimationFrame(() => setGrown(true));
        return () => cancelAnimationFrame(frame);
    }, []);

    return (
        <ol className={`demo7-results${large ? ' demo7-results--large' : ''}`} data-testid="results">
            {poll.options.map(({ label, votes = 0 }, index) => {
                const percentage = percentages[index];

                return (
                    <li className="demo7-result" data-testid="result" key={label}>
                        <div className="demo7-result-text">
                            <span className="demo7-result-label">
                                {label}
                                {index === ownOption && <span className="demo7-result-own"> {results.own}</span>}
                            </span>
                            <span className="demo7-result-votes">
                                {insertInPlaceholders(votes === 1 ? results.vote : results.votes, String(votes))}
                            </span>
                        </div>
                        <div className="demo7-result-figure">
                            <div className="demo7-result-track">
                                <div
                                    className="demo7-result-bar"
                                    style={{ inlineSize: `${grown ? percentage : 0}%` }}
                                />
                            </div>
                            <span className="demo7-result-share">{percentage}%</span>
                        </div>
                    </li>
                );
            })}
        </ol>
    );
};

export default Results;
