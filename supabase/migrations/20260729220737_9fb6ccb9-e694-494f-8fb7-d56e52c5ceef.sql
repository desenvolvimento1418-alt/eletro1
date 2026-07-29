
CREATE POLICY "own photo files" ON storage.objects FOR ALL TO authenticated
USING (bucket_id = 'project-photos' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'project-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "own branding files" ON storage.objects FOR ALL TO authenticated
USING (bucket_id = 'branding' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'branding' AND (storage.foldername(name))[1] = auth.uid()::text);
