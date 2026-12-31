Special Technology data notes for Claude sessions

Backend is the Supabase project MTG Frankfurt Split (project id zasyjjoypkpvyqdueums). All tables start with st_ in the public schema. Owner only data is guarded by row level security; a Claude session using the Supabase connector runs SQL as the database owner, so plain inserts work. Find a person by name with a subquery on st_people.display_name, and stop to ask the owner if the name matches more than one row.

Tables a Claude session writes to

st_person_notes: one row per person. Columns person_id, notes, important_dates, last_connected (date), golden_six (true or false), updated_at. Update the existing row, or insert with on conflict (person_id) do update.

st_callbacks: one row per callback moment. Columns person_id, bit_id (optional, links to a running bit), moment, happened_on (date, defaults to today), place, technique (for example Pattern interrupt), next_callback.

st_bits: one row per running bit. Columns person_id, title. Callbacks join a bit through st_callbacks.bit_id.

st_vehicles: columns person_id, year, make, model, color, mods, mileage. Vehicles with the same make and model link people together on the map.

st_links: two people who know each other. Columns person_a, person_b, label.

st_intake: photo and voice entries. Columns person_id, narration, photo_path, audio_path, extracted (json), analysis_status. A Claude session can add a narration only entry by leaving photo_path and audio_path empty.

Examples

insert into st_callbacks (person_id, moment, place, technique, next_callback)
select id, 'Ordered a strange number of items', 'Counter', 'Pattern interrupt', 'Order an even stranger number next time'
from st_people where display_name ilike 'sample person';

insert into st_bits (person_id, title) select id, 'Odd order numbers' from st_people where display_name ilike 'sample person';

update st_person_notes set notes = notes || E'\nLikes early shifts', updated_at = now()
where person_id = (select id from st_people where display_name ilike 'sample person');

st_places: businesses or spots where interactions happen. Columns name, address, lat, lon, in_field_twin. Link a callback or intake entry to it with place_id. Pin to the place only, never to where a person lives or is.

Field Twin bridge: the owner page copies a place into field_twin_places with kind place and source specialtech, using the same id, so Field Twin lists it under Go for the same signed in account. Only place name, address and location go across, never people or notes.

Tables to leave alone: st_admins, st_admin_claim, st_people.invite_code and st_people.user_id.
