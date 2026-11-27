-- Community Pulse | 009: OPTIONAL demo data - 19 realistic community needs (Arabic) across Egypt
--
-- LOCATION: supabase/optional/ (deliberately NOT supabase/migrations/), so `supabase db push` never applies it.
-- MANUAL ONLY: open it in the Supabase SQL Editor and run it yourself, and only on a development or demo project.
-- It is not part of the required setup and must not be run on a production project with real community data.
--
-- Run this only if you want sample content. It is idempotent: every need has a fixed id and is inserted with
-- "on conflict (id) do nothing", so running it again never duplicates or overwrites anything (including edits you made).
--
-- * NO users, profiles, votes, comments or notifications are created. `needs.created_by` must reference a real profile, so
--   the needs are attached to your first ADMIN account (or, if there is no admin, your oldest account).
--   If nobody has registered yet the script does nothing and prints a notice: register first, then run it.
-- * Status mix: 7 approved, 3 under review, 3 in progress, 3 resolved (all public) + 2 pending and 1 rejected (private:
--   RLS shows them only to their owner and admins).
-- * votes_count stays 0 on purpose: that counter is maintained by a trigger from real votes, so seeding it would make it
--   disagree with the votes table. Real users create votes and comments from the app.
-- * Inserting does not fire any notification (the notification trigger only reacts to a status UPDATE).
-- Remove the demo rows again with:  delete from public.needs where id::text like 'c0a11e00-0000-4000-8000-0000000000__';

do $$
declare
  owner_id uuid;
begin
  select id into owner_id from public.profiles order by (role = 'admin') desc, created_at limit 1;
  if owner_id is null then
    raise notice '009_demo_needs: no profile exists yet, nothing was inserted. Register an account, then run this file again.';
    return;
  end if;

  insert into public.needs
    (id, title, description, category_id, governorate, city, priority, affected_people, status, admin_note,
     created_by, reviewed_by, reviewed_at, created_at)
  select
    v.id::uuid, v.title, v.description, c.id, v.governorate, v.city, v.priority::public.need_priority, v.affected, v.status::public.need_status, v.admin_note,
    owner_id,
    case when v.status = 'pending' then null else owner_id end,
    case when v.status = 'pending' then null else now() - make_interval(days => v.days_ago - 1) end,
    now() - make_interval(days => v.days_ago)
  from (values
    ('c0a11e00-0000-4000-8000-000000000001', 'إنارة الشارع الرئيسي بالقرية', 'الشارع الرئيسي الذي يربط القرية بالطريق الزراعي بلا إنارة منذ أكثر من عام، مما يعرّض الأهالي وطلاب المدارس للخطر عند العودة مساءً. نطلب تركيب أعمدة إنارة وصيانة الكابلات.', 'infrastructure', 'sohag', 'طهطا', 'high', 4500, 'approved', null, 140),
    ('c0a11e00-0000-4000-8000-000000000002', 'نقص الأطباء في الوحدة الصحية', 'الوحدة الصحية بالمركز يعمل بها طبيب واحد فقط لخدمة عدة قرى، ويضطر المرضى للانتظار ساعات أو السفر إلى المدينة. نحتاج إلى أطباء إضافيين وتوفير الأدوية الأساسية.', 'healthcare', 'minya', 'مغاغة', 'urgent', 12000, 'under_review', null, 120),
    ('c0a11e00-0000-4000-8000-000000000003', 'تراكم القمامة بجوار المدرسة', 'تتراكم القمامة يوميًا بجوار سور المدرسة الإعدادية وتنتشر الروائح والحشرات. نطلب تخصيص حاويات ومواعيد ثابتة لرفع المخلفات.', 'environment', 'giza', 'الهرم', 'high', 2500, 'in_progress', null, 105),
    ('c0a11e00-0000-4000-8000-000000000004', 'ازدحام شديد وغياب مواقف الميكروباص', 'تفتقر المنطقة إلى موقف منظم للميكروباص، فتتوقف السيارات في عرض الطريق وتتعطل الحركة في ساعات الذروة. نحتاج إلى موقف رسمي وإشارات تنظيمية.', 'transportation', 'cairo', 'شبرا الخيمة', 'medium', 30000, 'approved', null, 98),
    ('c0a11e00-0000-4000-8000-000000000005', 'طفح مياه الصرف في الشارع الخلفي', 'تتكرر أعطال شبكة الصرف الصحي ويطفح الماء في الشارع الخلفي للحي، وتتأثر المحال والمنازل المجاورة. نطلب إصلاحًا جذريًا للخط الرئيسي.', 'infrastructure', 'alexandria', 'العجمي', 'high', 6000, 'approved', null, 90),
    ('c0a11e00-0000-4000-8000-000000000006', 'كثافة الفصول في المدرسة الابتدائية', 'تضم بعض الفصول أكثر من سبعين تلميذًا، مما يضعف التحصيل. تم الاتفاق على إضافة فصول جديدة وتوزيع التلاميذ على فترتين.', 'education', 'dakahlia', 'المنصورة', 'medium', 900, 'resolved', null, 150),
    ('c0a11e00-0000-4000-8000-000000000007', 'غياب سيارة إسعاف بالمركز', 'لا توجد سيارة إسعاف مجهزة في المركز، وتتأخر الحالات الطارئة حتى وصول سيارة من مدينة أخرى. نطلب توفير سيارة إسعاف وسائق مدرب.', 'healthcare', 'assiut', 'أبنوب', 'urgent', 40000, 'approved', null, 75),
    ('c0a11e00-0000-4000-8000-000000000008', 'تطوير مكتب البريد وإضافة ماكينة صرف', 'مكتب البريد صغير ويفتقر إلى ماكينة صرف آلي، ويقف كبار السن في طوابير طويلة لصرف المعاشات. نطلب توسعة المكتب وتركيب ماكينة صرف.', 'public-services', 'aswan', 'كوم أمبو', 'medium', 8000, 'in_progress', null, 70),
    ('c0a11e00-0000-4000-8000-000000000009', 'ضعف خدمة الإنترنت بالقرى المجاورة', 'تنقطع خدمة الإنترنت باستمرار وتكون سرعتها ضعيفة جدًا، مما يعطل الدراسة عن بعد والأعمال الصغيرة. نطلب تقوية الشبكة ومد كابلات ألياف ضوئية.', 'technology', 'qena', 'نجع حمادي', 'medium', 15000, 'approved', null, 66),
    ('c0a11e00-0000-4000-8000-000000000010', 'تلوث الترعة بمخلفات المصانع', 'تُلقى مخلفات سائلة في الترعة التي يعتمد عليها المزارعون في الري، وظهرت آثار على المحاصيل. نطلب فحص المياه ومحاسبة المخالفين.', 'environment', 'sharqia', 'الزقازيق', 'high', 7000, 'under_review', null, 60),
    ('c0a11e00-0000-4000-8000-000000000011', 'رصف الطريق الرابط بين القريتين', 'الطريق بين القريتين مليء بالحفر والمطبات وتتعطل عليه سيارات نقل الطلاب والمحاصيل. تم رصف الطريق بالكامل بعد المتابعة.', 'transportation', 'beheira', 'دمنهور', 'medium', 9000, 'resolved', null, 130),
    ('c0a11e00-0000-4000-8000-000000000012', 'انقطاع مياه الشرب لساعات طويلة', 'تنقطع مياه الشرب يوميًا لعدة ساعات خاصة في الصيف، ويضطر الأهالي لشراء المياه. نطلب رفع كفاءة محطة المياه وزيادة ضخها.', 'infrastructure', 'fayoum', 'إطسا', 'urgent', 11000, 'in_progress', null, 55),
    ('c0a11e00-0000-4000-8000-000000000013', 'مركز تدريب مهني للشباب', 'لا يوجد مركز لتدريب الشباب على المهن الحديثة بالمنطقة، ويضطر الراغبون للسفر لمدن بعيدة. نقترح تخصيص مبنى مهجور كمركز تدريب.', 'education', 'luxor', 'إسنا', 'low', 5000, 'approved', null, 48),
    ('c0a11e00-0000-4000-8000-000000000014', 'ازدحام مكتب السجل المدني', 'يعاني المواطنون من الانتظار لساعات لاستخراج الأوراق الرسمية بسبب قلة الموظفين. تم تطبيق نظام حجز المواعيد وزيادة الشبابيك.', 'public-services', 'gharbia', 'طنطا', 'medium', 20000, 'resolved', null, 110),
    ('c0a11e00-0000-4000-8000-000000000015', 'نقص تجهيزات وحدة غسيل الكلى', 'الوحدة تعمل بعدد أجهزة أقل من حاجة المرضى، مما يؤخر مواعيد الجلسات. نطلب إضافة أجهزة وفنيين.', 'healthcare', 'monufia', 'شبين الكوم', 'urgent', 350, 'pending', null, 6),
    ('c0a11e00-0000-4000-8000-000000000016', 'حديقة عامة لأطفال الحي', 'لا توجد مساحات آمنة للعب الأطفال في الحي، ويلعبون في الشارع. نقترح تحويل أرض فضاء إلى حديقة صغيرة.', 'other', 'beni-suef', 'ببا', 'low', 3000, 'pending', null, 3),
    ('c0a11e00-0000-4000-8000-000000000017', 'مطالبة مكررة بإصلاح طريق', 'تم تقديم هذا الطلب مسبقًا بنفس التفاصيل ويجري تنفيذه ضمن طلب آخر منشور على المنصة.', 'transportation', 'qalyubia', 'بنها', 'low', 1000, 'rejected', 'طلب مكرر: يرجى دعم الطلب الأصلي المنشور بدلًا من تقديم طلب جديد.', 40),
    ('c0a11e00-0000-4000-8000-000000000018', 'نقطة خدمات حكومية بالمدينة السياحية', 'يضطر السكان لقطع مسافة طويلة لإنهاء الإجراءات الحكومية، ونقترح فتح نقطة خدمات متكاملة داخل الحي.', 'public-services', 'red-sea', 'الغردقة', 'medium', 14000, 'under_review', null, 35),
    ('c0a11e00-0000-4000-8000-000000000019', 'تحسين خدمة النقل العام بين الأحياء', 'تقل مواعيد الحافلات العامة بعد الظهر وتتأخر عن الجداول المعلنة. نطلب زيادة عدد الحافلات وإعلان مواعيد دقيقة.', 'transportation', 'suez', 'السويس', 'medium', 25000, 'approved', null, 25)
  ) as v(id, title, description, slug, governorate, city, priority, affected, status, admin_note, days_ago)
  join public.categories c on c.slug = v.slug
  on conflict (id) do nothing;
end $$;
