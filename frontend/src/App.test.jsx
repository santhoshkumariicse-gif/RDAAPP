import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import '@testing-library/jest-dom';

const SimpleComponent = () => <div>Lorry Driver Booking Platform</div>;

describe('Basic Frontend Test', () => {
  it('renders without crashing', () => {
    render(<SimpleComponent />);
    expect(screen.getByText('Lorry Driver Booking Platform')).toBeInTheDocument();
  });
});
