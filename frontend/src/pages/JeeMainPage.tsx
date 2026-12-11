import React from 'react';
import '../styles/getStartedDesign.css';

/** Blank destination page opened from the NTA card on /get-started. */
export const JeeMainPage: React.FC = () => {
  return (
    <div className="gs-viewport">
      <main className="gs-phone-shell gs-phone-shell--blank" aria-label="JEE Main" />
    </div>
  );
};
