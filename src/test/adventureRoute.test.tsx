import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

// The route boundary must discard all child game state on each level change.
vi.mock('@/pages/AdventureGamePage', () => ({ default: () => {
  const { levelId } = useParams();
  const navigate = useNavigate();
  const [score, setScore] = useState(0);
  return <><div>Score: {score}</div><button onClick={() => setScore(150)}>Score points</button>
    <button onClick={() => navigate(levelId === 'adv-1' ? '/adventure/adv-2' : '/adventure/adv-4')}>Next level</button></>;
} }));
import { AdventureLevelRoute } from '@/App';

describe('adventure level isolation', () => {
  it('starts level 2 and the first-world bomb level at zero after a scored level', () => {
    render(<MemoryRouter initialEntries={['/adventure/adv-1']}><Routes>
      <Route path="/adventure/:levelId" element={<AdventureLevelRoute />} />
    </Routes></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Score points' }));
    expect(screen.getByText('Score: 150')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next level' }));
    expect(screen.getByText('Score: 0')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Score points' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next level' }));
    expect(screen.getByText('Score: 0')).toBeInTheDocument();
  });
});
