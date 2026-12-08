const { supabase } = require('../config/supabase');

const STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'student-documents';
const SIGNED_URL_EXPIRY_SECONDS = 3600; // 1 hour

/**
 * Verifies the student exists and that a student user only accesses their own record.
 */
const verifyStudentAccess = async (studentId, requestingUser) => {
  const { data: student, error } = await supabase
    .from('students')
    .select('id, profile_id')
    .eq('id', studentId)
    .single();

  if (error || !student) {
    const err = new Error('Student not found.');
    err.statusCode = 404;
    throw err;
  }

  if (requestingUser && requestingUser.role === 'student' && student.profile_id !== requestingUser.id) {
    const err = new Error('Forbidden: You can only access your own personal details.');
    err.statusCode = 403;
    throw err;
  }

  return student;
};

const getPersonalDetails = async (studentId, requestingUser) => {
  await verifyStudentAccess(studentId, requestingUser);

  const { data, error } = await supabase
    .from('student_personal_details')
    .select('*')
    .eq('student_id', studentId)
    .maybeSingle();

  if (error) {
    const err = new Error(error.message);
    err.statusCode = 500;
    throw err;
  }

  if (data && data.profile_picture_path) {
    const { data: signed } = await supabase.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(data.profile_picture_path, SIGNED_URL_EXPIRY_SECONDS);
    data.profile_picture_url = signed?.signedUrl || null;
  }

  return data;
};

const upsertPersonalDetails = async (studentId, payload, requestingUser) => {
  await verifyStudentAccess(studentId, requestingUser);

  const allowedFields = [
    'date_of_birth',
    'gender',
    'phone_number',
    'current_address',
    'permanent_address',
    'guardian_name',
    'guardian_relationship',
    'guardian_phone',
    'emergency_contact_name',
    'emergency_contact_phone',
  ];

  const record = {
    student_id: studentId,
    updated_at: new Date().toISOString(),
  };

  for (const field of allowedFields) {
    if (payload[field] !== undefined) {
      record[field] = payload[field];
    }
  }

  const { data, error } = await supabase
    .from('student_personal_details')
    .upsert(record, { onConflict: 'student_id' })
    .select()
    .single();

  if (error) {
    const err = new Error(error.message);
    err.statusCode = 400;
    throw err;
  }

  return data;
};

const uploadProfilePicture = async (studentId, file, requestingUser) => {
  await verifyStudentAccess(studentId, requestingUser);

  const ext = file.originalname.split('.').pop();
  const storagePath = `students/${studentId}/profile-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, file.buffer, {
      contentType: file.mimetype,
      upsert: true,
    });

  if (uploadError) {
    const err = new Error(`Storage upload failed: ${uploadError.message}`);
    err.statusCode = 500;
    throw err;
  }

  const { data, error: dbError } = await supabase
    .from('student_personal_details')
    .upsert(
      {
        student_id: studentId,
        profile_picture_path: storagePath,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'student_id' }
    )
    .select()
    .single();

  if (dbError) {
    const err = new Error(dbError.message);
    err.statusCode = 500;
    throw err;
  }

  return data;
};

const uploadDocument = async (studentId, file, documentType, requestingUser) => {
  await verifyStudentAccess(studentId, requestingUser);

  const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `students/${studentId}/documents/${Date.now()}-${sanitizedName}`;

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, file.buffer, {
      contentType: file.mimetype,
    });

  if (uploadError) {
    const err = new Error(`Storage upload failed: ${uploadError.message}`);
    err.statusCode = 500;
    throw err;
  }

  const { data, error: dbError } = await supabase
    .from('student_documents')
    .insert([
      {
        student_id: studentId,
        document_type: documentType || 'general',
        file_name: file.originalname,
        storage_path: storagePath,
        mime_type: file.mimetype,
        file_size: file.size,
      },
    ])
    .select()
    .single();

  if (dbError) {
    const err = new Error(dbError.message);
    err.statusCode = 500;
    throw err;
  }

  return data;
};

const listDocuments = async (studentId, requestingUser) => {
  await verifyStudentAccess(studentId, requestingUser);

  const { data: docs, error } = await supabase
    .from('student_documents')
    .select('*')
    .eq('student_id', studentId)
    .order('uploaded_at', { ascending: false });

  if (error) {
    const err = new Error(error.message);
    err.statusCode = 500;
    throw err;
  }

  const docsWithUrls = await Promise.all(
    (docs || []).map(async (doc) => {
      const { data: signed } = await supabase.storage
        .from(STORAGE_BUCKET)
        .createSignedUrl(doc.storage_path, SIGNED_URL_EXPIRY_SECONDS);
      return {
        ...doc,
        signed_url: signed?.signedUrl || null,
      };
    })
  );

  return docsWithUrls;
};

const deleteDocument = async (studentId, documentId, requestingUser) => {
  await verifyStudentAccess(studentId, requestingUser);

  const { data: doc, error: findError } = await supabase
    .from('student_documents')
    .select('*')
    .eq('id', documentId)
    .eq('student_id', studentId)
    .single();

  if (findError || !doc) {
    const err = new Error('Document not found.');
    err.statusCode = 404;
    throw err;
  }

  const { error: storageError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .remove([doc.storage_path]);

  if (storageError) {
    const err = new Error(`Failed to remove file from storage: ${storageError.message}`);
    err.statusCode = 500;
    throw err;
  }

  const { error: deleteError } = await supabase
    .from('student_documents')
    .delete()
    .eq('id', documentId);

  if (deleteError) {
    const err = new Error(deleteError.message);
    err.statusCode = 500;
    throw err;
  }

  return doc;
};

module.exports = {
  getPersonalDetails,
  upsertPersonalDetails,
  uploadProfilePicture,
  uploadDocument,
  listDocuments,
  deleteDocument,
};
