import { findTimeOption } from './SelectDateTime';

describe('findTimeOption', () => {
  test('12:00am', () => {
    const option = findTimeOption(createDate(0, 0));
    expect(option.label).toEqual('12:00am');
  });
  test('09:15am', () => {
    const option = findTimeOption(createDate(9, 15));
    expect(option.label).toEqual('9:15am');
  });
  test('11:29am', () => {
    const option = findTimeOption(createDate(11, 29));
    expect(option.label).toEqual('11:15am');
  });
  test('12:30pm', () => {
    const option = findTimeOption(createDate(12, 30));
    expect(option.label).toEqual('12:30pm');
  });
  test('6:45pm', () => {
    const option = findTimeOption(createDate(18, 45));
    expect(option.label).toEqual('6:45pm');
  });
  test('11:24pm', () => {
    const option = findTimeOption(createDate(23, 24));
    expect(option.label).toEqual('11:15pm');
  });
  test('11:59pm', () => {
    const option = findTimeOption(createDate(23, 59));
    expect(option.label).toEqual('11:45pm');
  });
});

const createDate = (hour: number, minute: number) => {
  const value = new Date();
  value.setHours(hour, minute, 0);
  return value;
};
