import bcrypt from 'bcryptjs';

export const hashPassword = async (password: string) => {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(password, salt);
};

export const validatePassword = async (
  password: string,
  passwordHash: string,
) => {
  if (!passwordHash) {
    return false;
  }

  return await bcrypt.compare(password, passwordHash);
};
