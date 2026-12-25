// Addresses in the design preview: province and ward, no district. The person, the streets and the number are invented.
export type Address = { name: string; phone: string; province: string; ward: string; street: string };

export const addresses: Address[] = [
  {
    name: 'Trần Minh Anh',
    phone: '0900 000 123',
    province: 'Hà Nội',
    ward: 'Phường Cầu Giấy',
    street: 'Số 12, ngõ 34 phố Hoa Sen',
  },
  {
    name: 'Trần Minh Anh (cơ quan)',
    phone: '0900 000 123',
    province: 'TP. Hồ Chí Minh',
    ward: 'Phường Bến Thành',
    street: 'Tầng 5, 56 đường Hoa Mai',
  },
];

export const addressLine = ({ street, ward, province }: Address): string => `${street}, ${ward}, ${province}`;

/** 0900000123, without spaces, dots and the code of the country. */
const digits = (phone: string) => phone.replace(/\D/g, '').replace(/^84/, '0');

export const formatPhone = (phone: string): string => digits(phone).replace(/^(\d{4})(\d{3})(\d+)$/, '$1 $2 $3');

export const FIELDS = ['name', 'phone', 'province', 'ward', 'street'] as const;
export type Field = (typeof FIELDS)[number];

/** The fields that are empty or wrong, from top to bottom. */
export function checkAddress(address: Address): Field[] {
  return FIELDS.filter((field) =>
    field === 'phone' ? !/^0[35789]\d{8}$/.test(digits(address.phone)) : !address[field].trim(),
  );
}
