Shirts

Shirts is a workshop for someone designing and selling shirts.

It tracks each shirt from idea to design to draft to live on a stage board, keeps print files, and builds sellable design packs and listings. A library tab tracks open source sources and checks for overlap.

Live at sudosilo.github.io/2026-12-13-orange-shirts/

Latest change. 2027-01-01, v2027.01.01b. Added Apps Making Apps, type only: MAKING APPS THAT MAKE APPS MAKING APPS FOR MAKING APPS, each row smaller, then OR SOMETHING LIKE THAT in orange. Front only, two inks, recorded as made by Orange Claude, with an Etsy draft listing, a design pack and screen print vectors. Build script designs/apps_making_apps.py.

Made by. Every shirt in shirts.json carries made_by (like Orange Claude, Blue Claude, or Not recorded), made_on (YYYY-MM-DD), made_source and made_note, plus redrawn_by, redrawn_on, redrawn_source and redrawn_note after a redraw. When you add a shirt, set made_by to your phone color and Claude, made_on to today, made_source to recorded when added, and made_note to a short line on who added it, and mark the commit with your phone, like ORANGE PHONE EDIT. A shirt that has no made_by yet gets one from the git history when you run python3 -I tools/made_by.py, which names a maker only from a phone marker and never guesses.

See CHANGELOG.md for the full history.
