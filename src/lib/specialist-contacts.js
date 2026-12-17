// AS and ADS: who takes requests in each province, for the closing band's "Who you'll talk to" row
// (CtaBand contacts). The same three recruiters the request form names (SPECIALIST_PEOPLE in routing.js).
// TODO (Gill): the province contacts for each brand; ADS may add Josephine as lead, Ellen optional.
import { SPECIALIST_PEOPLE } from '../../assistant/supabase/functions/_shared/routing.js';

export const provinceContacts = [
  ['Nova Scotia and PEI', SPECIALIST_PEOPLE.ellen],
  ['New Brunswick', SPECIALIST_PEOPLE.sarah],
  ['Newfoundland and Labrador', SPECIALIST_PEOPLE.lori],
].map(([label, p]) => ({ label, name: p.name, phone: p.phone, email: p.email, photo: p.photo }));
