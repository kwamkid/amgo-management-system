-- Who tapped "กล้องไม่ขึ้น? เปิด Chrome / ดูวิธีตั้งค่ากล้อง" and how often (ui_events, from 29 Dec 2569)
select
  coalesce(u.full_name, e.auth_user_id::text, '(ไม่ได้ล็อกอิน)') as who,
  e.source                                   as where_tapped,  -- checkin_page / camera_modal
  count(*)                                   as taps,
  max(e.created_at at time zone 'Asia/Bangkok') as last_tap
from ui_events e
left join users u on u.id = e.auth_user_id
where e.event = 'camera_help_click'
group by 1, 2
order by taps desc;
