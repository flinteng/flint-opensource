import styled, { css } from 'styled-components';

export const SelectButton = styled.button<{ selected?: boolean }>`
  appearance: none;
  height: 40px;
  border: 1px solid #ccc;
  border-radius: 4px;
  background-color: white;
  cursor: pointer;
  padding: 0 5px;
  transition: all 0.2s linear;

  ${(props) => (props.selected ? selectedCss : '')}
`;

const selectedCss = css`
  color: white;
  background-color: var(--primary-color);
  border-color: var(--primary-color);
`;
