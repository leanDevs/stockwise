import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Pagination } from './ui';

describe('Pagination', () => {
  it('renders summary and moves to the next page', async () => {
    const onPageChange = jest.fn();

    render(
      <Pagination
        page={1}
        pageSize={10}
        totalItems={35}
        onPageChange={onPageChange}
        label="products"
      />,
    );

    expect(screen.getByText('Showing 1-10 of 35 products')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /next/i }));

    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('does not render for a single page of data', () => {
    const { container } = render(
      <Pagination
        page={1}
        pageSize={10}
        totalItems={10}
        onPageChange={() => undefined}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
