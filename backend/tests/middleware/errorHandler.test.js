const errorHandler = require('../../src/middleware/errorHandler');
const AppError = require('../../src/utils/AppError');

// A minimal fake of Express's response object that records what was sent.
const fakeRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

afterEach(() => jest.restoreAllMocks());

describe('errorHandler', () => {
  it('uses the status code and message of an AppError', () => {
    const res = fakeRes();

    errorHandler(new AppError('Event not found', 404), {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: 'Event not found' });
  });

  it('hides the details of unexpected errors behind a generic 500', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    const res = fakeRes();

    errorHandler(new Error('secret database details'), {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Internal server error' });
    // The real error is still logged for developers.
    expect(consoleError).toHaveBeenCalled();
  });
});