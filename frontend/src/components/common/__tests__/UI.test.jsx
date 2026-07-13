import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Button, Input, Modal } from '../UI';

describe('Common UI Components Unit Tests', () => {

  describe('Button Component', () => {
    it('renders with children text', () => {
      render(<Button>Click Me</Button>);
      expect(screen.getByText('Click Me')).toBeInTheDocument();
    });

    it('triggers onClick handler when clicked', () => {
      const handleClick = vi.fn();
      render(<Button onClick={handleClick}>Click Me</Button>);
      fireEvent.click(screen.getByText('Click Me'));
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('applies primary variant classes by default', () => {
      render(<Button>Primary Button</Button>);
      const buttonEl = screen.getByRole('button');
      expect(buttonEl.className).toContain('bg-accent');
      expect(buttonEl.className).toContain('hover:bg-accent-hover');
    });

    it('applies secondary variant classes when specified', () => {
      render(<Button variant="secondary">Secondary Button</Button>);
      const buttonEl = screen.getByRole('button');
      expect(buttonEl.className).toContain('bg-secondary-panel');
      expect(buttonEl.className).toContain('border-secondary-border');
    });

    it('applies outline variant classes when specified', () => {
      render(<Button variant="outline">Outline Button</Button>);
      const buttonEl = screen.getByRole('button');
      expect(buttonEl.className).toContain('border-accent');
      expect(buttonEl.className).toContain('text-accent');
    });

    it('applies ghost variant classes when specified', () => {
      render(<Button variant="ghost">Ghost Button</Button>);
      const buttonEl = screen.getByRole('button');
      expect(buttonEl.className).toContain('text-secondary-muted');
    });

    it('renders spinner SVG when isLoading is true', () => {
      render(<Button isLoading={true}>Submit</Button>);
      const buttonEl = screen.getByRole('button');
      expect(buttonEl.querySelector('svg')).toBeInTheDocument();
      expect(buttonEl.querySelector('svg').className.baseVal).toContain('animate-spin');
    });

    it('disables button when isLoading is true', () => {
      const handleClick = vi.fn();
      render(<Button isLoading={true} onClick={handleClick}>Submit</Button>);
      const buttonEl = screen.getByRole('button');
      expect(buttonEl).toBeDisabled();
      fireEvent.click(buttonEl);
      expect(handleClick).not.toHaveBeenCalled();
    });

    it('disables button and blocks clicks when disabled prop is true', () => {
      const handleClick = vi.fn();
      render(<Button disabled={true} onClick={handleClick}>Disabled</Button>);
      const buttonEl = screen.getByRole('button');
      expect(buttonEl).toBeDisabled();
      fireEvent.click(buttonEl);
      expect(handleClick).not.toHaveBeenCalled();
    });
  });

  describe('Input Component', () => {
    it('renders input element correctly', () => {
      render(<Input placeholder="Enter username" />);
      expect(screen.getByPlaceholderText('Enter username')).toBeInTheDocument();
    });

    it('displays label text when provided', () => {
      render(<Input label="Username" placeholder="Enter username" />);
      expect(screen.getByText('Username')).toBeInTheDocument();
    });

    it('displays error message when provided', () => {
      render(<Input error="Field is required" />);
      expect(screen.getByText('Field is required')).toBeInTheDocument();
    });

    it('applies error border styling when error is present', () => {
      render(<Input error="Error occurred" placeholder="Test" />);
      const inputEl = screen.getByPlaceholderText('Test');
      expect(inputEl.className).toContain('border-accent');
    });

    it('passes standard HTML attributes to input element', () => {
      render(<Input type="email" defaultValue="user@example.com" placeholder="Email" />);
      const inputEl = screen.getByPlaceholderText('Email');
      expect(inputEl).toHaveAttribute('type', 'email');
      expect(inputEl.value).toBe('user@example.com');
    });

    it('triggers onChange handler on typing', () => {
      const handleChange = vi.fn();
      render(<Input placeholder="Type here" onChange={handleChange} />);
      const inputEl = screen.getByPlaceholderText('Type here');
      fireEvent.change(inputEl, { target: { value: 'testing input' } });
      expect(handleChange).toHaveBeenCalledTimes(1);
    });
  });

  describe('Modal Component', () => {
    it('does not render modal content when isOpen is false', () => {
      render(<Modal isOpen={false} title="Test Modal">Modal Content</Modal>);
      expect(screen.queryByText('Test Modal')).not.toBeInTheDocument();
      expect(screen.queryByText('Modal Content')).not.toBeInTheDocument();
    });

    it('renders modal content when isOpen is true', () => {
      render(<Modal isOpen={true} title="Test Modal">Modal Content</Modal>);
      expect(screen.getByText('Test Modal')).toBeInTheDocument();
      expect(screen.getByText('Modal Content')).toBeInTheDocument();
    });

    it('displays title text when provided', () => {
      render(<Modal isOpen={true} title="My Title" />);
      expect(screen.getByText('My Title')).toBeInTheDocument();
    });

    it('displays children element content correctly', () => {
      render(
        <Modal isOpen={true}>
          <div data-testid="child-content">Inner Children Data</div>
        </Modal>
      );
      expect(screen.getByTestId('child-content')).toHaveTextContent('Inner Children Data');
    });

    it('calls onClose callback when cancel button is clicked', () => {
      const handleClose = vi.fn();
      render(<Modal isOpen={true} onClose={handleClose}>Content</Modal>);
      fireEvent.click(screen.getByText('Cancel'));
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it('applies custom maxWidth class name based on max-width prop', () => {
      render(<Modal isOpen={true} maxWidth="max-w-xl">Content</Modal>);
      const modalBox = screen.getByText('Content').closest('div');
      expect(modalBox.className).toContain('max-w-xl');
    });
  });

});
