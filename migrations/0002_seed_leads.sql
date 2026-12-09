-- Demo leads previously inserted by seedIfEmpty() when the leads table was empty.
-- Runs once, when this migration is applied. Delete this file before the first
-- apply if a production database should start empty.

INSERT INTO leads (
  id, first_name, last_name, phone, email, source, vehicle, interest, stage, ai_handled, estimated_value
) VALUES
  ('L-2001', 'Mike', 'Henderson', '(303) 555-2001', 'mike.henderson@gmail.com', 'website', '2024 Ford F-150', 'ARE CX Series topper', 'new_lead', 1, 3400),
  ('L-2002', 'Sarah', 'Martinez', '(720) 555-2002', 'sarah.martinez@gmail.com', 'google_ads', '2023 Toyota Tacoma', 'ARE Overland', 'contacted', 1, 4100),
  ('L-2003', 'Tom', 'Walker', '(303) 555-2003', 'tom.walker@gmail.com', 'facebook', '2023 Chevy Silverado', 'Leer 100R topper', 'conversation', 1, 2900),
  ('L-2004', 'Jennifer', 'Chen', '(720) 555-2004', 'jennifer.chen@gmail.com', 'referral', '2024 RAM 1500', 'ARE Z Series', 'sale_pending', 1, 3800),
  ('L-2005', 'David', 'O''Brien', '(303) 555-2005', 'david.obrien@gmail.com', 'walk_in', '2023 Ford F-250', 'ARE RT Series', 'in_order', 1, 4600),
  ('L-2006', 'Lisa', 'Patel', '(720) 555-2006', 'lisa.patel@gmail.com', 'website', '2024 Chevy Colorado', 'Snugtop Hi-Liner', 'new_lead', 1, 3100);

INSERT INTO lead_messages (lead_id, sender, body) VALUES
  ('L-2001', 'system', 'Lead created from website form'),
  ('L-2002', 'system', 'Lead created from Google Ads'),
  ('L-2002', 'ai', 'Hi! This is Sarah from Suburban Toppers. I saw you were looking at the ARE Overland for your 2023 Tacoma. Do you have a few minutes to chat?'),
  ('L-2003', 'ai', 'Hi! This is Sarah from Suburban Toppers. I saw you were looking at the Leer 100R for your Silverado.'),
  ('L-2003', 'customer', 'Yes, I''m interested. What colors do you have in stock?'),
  ('L-2003', 'ai', 'Great question! We have Black, White, Silver, and Charcoal in stock right now. Want to come by for a look?'),
  ('L-2004', 'ai', 'Hi Jennifer! Just confirming your appointment for Saturday at 10am.'),
  ('L-2004', 'customer', 'Confirmed, see you then.'),
  ('L-2004', 'system', 'Appointment confirmed via SMS for Sat 10:00am'),
  ('L-2005', 'ai', 'Thanks for choosing Suburban Toppers! Your order is confirmed.'),
  ('L-2005', 'system', 'Invoice INV-2026-0847 created — $4,600'),
  ('L-2006', 'system', 'Lead created from website form');
