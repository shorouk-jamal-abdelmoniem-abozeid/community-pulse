/**
 * The 27 Egyptian governorates. The database column needs.governorate is plain text, so we store these
 * stable English keys and translate them for display (the "governorates" section of each needs.json translation file).
 * This keeps filtering consistent no matter which language the author was using.
 */
export const governorateKeys = [
  'cairo', 'giza', 'alexandria', 'qalyubia', 'port-said', 'suez', 'dakahlia', 'sharqia', 'gharbia',
  'monufia', 'beheira', 'kafr-el-sheikh', 'damietta', 'ismailia', 'fayoum', 'beni-suef', 'minya',
  'assiut', 'sohag', 'qena', 'luxor', 'aswan', 'red-sea', 'new-valley', 'matrouh', 'north-sinai', 'south-sinai',
] as const;
