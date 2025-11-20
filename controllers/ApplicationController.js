const {
  Application,
  ApplicationReferralInfo,
  ApplicationMotorcycle,
  ApplicationBilling,
  ApplicationPersonalDetails,
  ApplicationAddressDetails,
  ApplicationBeneficialOwnerDetails,
  ApplicationBusinessEmploymentDetails,
  ApplicationSpouseDetails,
  ApplicationMonthlyIncomeComputation,
  ApplicationPersonalReferences,
  Motorcycle,
  sequelize
} = require('../models');
const { recordLogFromRequest } = require('../utils/activityLogger');

const includeApplicationRelations = [
  { model: ApplicationReferralInfo, as: 'referralInfo' },
  { model: ApplicationPersonalDetails, as: 'personalDetails' },
  { model: ApplicationAddressDetails, as: 'addressDetails' },
  { model: ApplicationBeneficialOwnerDetails, as: 'beneficialOwnerDetails' },
  { model: ApplicationBusinessEmploymentDetails, as: 'businessEmploymentDetails' },
  { model: ApplicationSpouseDetails, as: 'spouseDetails' },
  { model: ApplicationMonthlyIncomeComputation, as: 'monthlyIncome' },
  { model: ApplicationPersonalReferences, as: 'personalReferences' },
  { model: ApplicationBilling, as: 'billing' },
  {
    model: ApplicationMotorcycle,
    as: 'applicationMotorcycle',
    include: [{ model: Motorcycle, as: 'motorcycle' }]
  }
];

const toNullIfEmpty = (value) => {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  return value;
};

const toNumberOrNull = (value) => {
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
};

const toDateOrNull = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
};

const hasMeaningfulValue = (data = {}) => {
  return Object.values(data).some((value) => {
    if (value === undefined || value === null) return false;
    if (typeof value === 'string') {
      return value.trim() !== '';
    }
    return true;
  });
};

const toPlainObject = (record) => (record ? record.get({ plain: true }) : null);

const formatApplicantName = (personalDetails, fallbackName) => {
  if (personalDetails) {
    const parts = [
      personalDetails.firstName,
      personalDetails.middleName,
      personalDetails.lastName
    ].filter(Boolean);
    if (parts.length) {
      return parts.join(' ');
    }
  }
  return fallbackName || 'N/A';
};

const formatApplicationSummary = (application) => {
  // Get name - prefer personalDetails, fallback to referralInfo name
  const applicantName = formatApplicantName(
    application.personalDetails,
    application.referralInfo?.name
  );
  
  // Get contact info from addressDetails
  const mobilePhone = application.addressDetails?.mobilePhone || null;
  const emailAddress = application.addressDetails?.emailAddress || null;
  const contactNumber = mobilePhone || '-';
  const contactEmail = emailAddress || '-';
  
  // Build address from address details
  let address = null;
  if (application.addressDetails) {
    const ad = application.addressDetails;
    const addressParts = [
      ad.presentStreet,
      ad.presentBrgy,
      ad.presentCity,
      ad.presentProvince
    ].filter(Boolean);
    address = addressParts.length > 0 ? addressParts.join(', ').trim() : null;
  }
  
  const motorcycleRecord = application.applicationMotorcycle?.motorcycle;
  const motorcycleNameRaw = motorcycleRecord
    ? `${motorcycleRecord.brand || ''} ${motorcycleRecord.model || ''}`.trim()
    : '';
  const motorcycleName = motorcycleNameRaw || '-';
  const paymentMethod = application.billing?.payment_method || 'cash';
  const downpayment =
    application.billing?.downpayment ??
    application.referralInfo?.downpayment ??
    0;
  const loanAmount =
    application.billing?.loan_amount ??
    application.referralInfo?.loanAmount ??
    0;
  const dateTime = application.referralInfo?.dateTime || application.createdAt;

  return {
    id: application.id,
    applicantName,
    contactNumber,
    mobilePhone,
    emailAddress,
    contactEmail,
    address,
    motorcycleName,
    paymentMethod,
    downpayment,
    loanAmount,
    dateTime
  };
};

const formatApplicationDetails = (application) => {
  const referralInfo = toPlainObject(application.referralInfo);
  const personalDetails = toPlainObject(application.personalDetails);
  const addressDetails = toPlainObject(application.addressDetails);
  const beneficialOwnerDetails = toPlainObject(
    application.beneficialOwnerDetails
  );
  const businessEmploymentDetails = toPlainObject(
    application.businessEmploymentDetails
  );
  const spouseDetails = toPlainObject(application.spouseDetails);
  const monthlyIncome = toPlainObject(application.monthlyIncome);
  const personalReferences = toPlainObject(application.personalReferences);
  const motorcycleRecord = application.applicationMotorcycle?.motorcycle
    ? application.applicationMotorcycle.motorcycle.get({ plain: true })
    : null;
  const billingRecord = application.billing
    ? {
        paymentMethod: application.billing.payment_method,
        terms: application.billing.terms,
        startDate: application.billing.start_date,
        endDate: application.billing.end_date,
        loanAmount: application.billing.loan_amount,
        downpayment: application.billing.downpayment
      }
    : null;

  return {
    id: application.id,
    applicantName: formatApplicantName(
      application.personalDetails,
      application.referralInfo?.name
    ),
    referralInfo,
    personalDetails,
    addressDetails,
    beneficialOwnerDetails,
    businessEmploymentDetails,
    spouseDetails,
    monthlyIncome,
    personalReferences,
    motorcycle: motorcycleRecord,
    billing: billingRecord,
    contact: {
      mobilePhone: addressDetails?.mobilePhone || null,
      emailAddress: addressDetails?.emailAddress || null,
      homeTelNo: addressDetails?.homeTelNo || null
    },
    createdAt: application.createdAt,
    updatedAt: application.updatedAt
  };
};

const buildReferralInfoPayload = (referralInfo = {}) => ({
  name: toNullIfEmpty(referralInfo.name),
  dealer: toNullIfEmpty(referralInfo.dealer),
  dealerCode: toNullIfEmpty(referralInfo.dealerCode),
  dateTime: toDateOrNull(referralInfo.dateTime),
  borrowerType: toNullIfEmpty(referralInfo.borrowerType),
  loanPurpose: toNullIfEmpty(referralInfo.loanPurpose),
  loanType: toNullIfEmpty(referralInfo.loanType),
  loanAmount: toNumberOrNull(referralInfo.loanAmount),
  term: toNumberOrNull(referralInfo.term),
  downpayment: toNumberOrNull(referralInfo.downpayment)
});

const buildBillingPayload = (details = {}) => ({
  payment_method: details.paymentMethod,
  terms: toNullIfEmpty(details.terms),
  start_date: toDateOrNull(details.startDate),
  end_date: toDateOrNull(details.endDate),
  loan_amount: toNumberOrNull(details.loanAmount ?? details.amount),
  downpayment: toNumberOrNull(details.downpayment)
});

const buildPersonalDetailsPayload = (details = {}) => ({
  firstName: toNullIfEmpty(details.firstName),
  middleName: toNullIfEmpty(details.middleName),
  lastName: toNullIfEmpty(details.lastName),
  nickname: toNullIfEmpty(details.nickname),
  gender: toNullIfEmpty(details.gender),
  nationality: toNullIfEmpty(details.nationality),
  age: toNumberOrNull(details.age),
  birthdate: toDateOrNull(details.birthdate),
  tin: toNullIfEmpty(details.tin),
  maritalStatus: toNullIfEmpty(details.maritalStatus),
  birthplace: toNullIfEmpty(details.birthplace),
  sssGsis: toNullIfEmpty(details.sssGsis),
  children: toNullIfEmpty(details.children),
  education: toNullIfEmpty(details.education),
  motherFirstName: toNullIfEmpty(details.motherFirstName),
  motherMiddleName: toNullIfEmpty(details.motherMiddleName),
  motherLastName: toNullIfEmpty(details.motherLastName),
  dependents: toNumberOrNull(details.dependents)
});

const buildAddressDetailsPayload = (details = {}) => ({
  presentStreet: toNullIfEmpty(details.presentStreet),
  presentBrgy: toNullIfEmpty(details.presentBrgy),
  presentCity: toNullIfEmpty(details.presentCity),
  presentProvince: toNullIfEmpty(details.presentProvince),
  presentZipCode: toNullIfEmpty(details.presentZipCode),
  residenceOwnership: toNullIfEmpty(details.residenceOwnership),
  residenceOthersSpecify: toNullIfEmpty(details.residenceOthersSpecify),
  homeTelNo: toNullIfEmpty(details.homeTelNo),
  homeFaxNo: toNullIfEmpty(details.homeFaxNo),
  lengthOfStayYears: toNumberOrNull(details.lengthOfStayYears),
  lengthOfStayMonths: toNumberOrNull(details.lengthOfStayMonths),
  mobilePhone: toNullIfEmpty(details.mobilePhone),
  mobilePhoneType: toNullIfEmpty(details.mobilePhoneType),
  emailAddress: toNullIfEmpty(details.emailAddress),
  permanentStreet: toNullIfEmpty(details.permanentStreet),
  permanentBrgy: toNullIfEmpty(details.permanentBrgy),
  permanentCity: toNullIfEmpty(details.permanentCity),
  permanentProvince: toNullIfEmpty(details.permanentProvince),
  permanentZipCode: toNullIfEmpty(details.permanentZipCode),
  previousStreet: toNullIfEmpty(details.previousStreet),
  previousBrgy: toNullIfEmpty(details.previousBrgy),
  previousCity: toNullIfEmpty(details.previousCity),
  previousProvince: toNullIfEmpty(details.previousProvince),
  previousZipCode: toNullIfEmpty(details.previousZipCode),
  facebook: toNullIfEmpty(details.facebook),
  instagram: toNullIfEmpty(details.instagram),
  socialMediaOthers: toNullIfEmpty(details.socialMediaOthers)
});

const buildBeneficialOwnerPayload = (details = {}) => ({
  branchUnit: toNullIfEmpty(details.branchUnit),
  accountName: toNullIfEmpty(details.accountName),
  accountNo: toNullIfEmpty(details.accountNo),
  cifNo: toNullIfEmpty(details.cifNo),
  beneficiaryName: toNullIfEmpty(details.beneficiaryName),
  beneficiaryAddress: toNullIfEmpty(details.beneficiaryAddress),
  beneficiaryBirth: toDateOrNull(details.beneficiaryBirth),
  beneficiaryBirthplace: toNullIfEmpty(details.beneficiaryBirthplace),
  beneficiaryContact: toNullIfEmpty(details.beneficiaryContact),
  beneficiaryNationality: toNullIfEmpty(details.beneficiaryNationality),
  beneficiaryOwnership: toNumberOrNull(details.beneficiaryOwnership)
});

const buildBusinessEmploymentPayload = (details = {}) => ({
  employerName: toNullIfEmpty(details.employerName),
  natureBusiness: toNullIfEmpty(details.natureBusiness),
  yearsBusiness: toNumberOrNull(details.yearsBusiness),
  employerStreet: toNullIfEmpty(details.employerStreet),
  employerBrgy: toNullIfEmpty(details.employerBrgy),
  employerCity: toNullIfEmpty(details.employerCity),
  employerZip: toNullIfEmpty(details.employerZip),
  businessRegistered: toNullIfEmpty(details.businessRegistered),
  employmentStatus: toNullIfEmpty(details.employmentStatus),
  employmentOthersSpecify: toNullIfEmpty(details.employmentOthersSpecify),
  employmentEmail: toNullIfEmpty(details.employmentEmail),
  natureWork: toNullIfEmpty(details.natureWork),
  employmentTelFax: toNullIfEmpty(details.employmentTelFax),
  rankPosition: toNullIfEmpty(details.rankPosition),
  previousEmployerName: toNullIfEmpty(details.previousEmployerName),
  previousEmployerTel: toNullIfEmpty(details.previousEmployerTel),
  previousServiceYears: toNumberOrNull(details.previousServiceYears),
  previousServiceMonths: toNumberOrNull(details.previousServiceMonths),
  previousEmployerStreet: toNullIfEmpty(details.previousEmployerStreet),
  previousEmployerBrgy: toNullIfEmpty(details.previousEmployerBrgy),
  previousEmployerCity: toNullIfEmpty(details.previousEmployerCity),
  previousEmployerZip: toNullIfEmpty(details.previousEmployerZip),
  previousRankPosition: toNullIfEmpty(details.previousRankPosition)
});

const buildSpouseDetailsPayload = (details = {}) => ({
  spouseFirstName: toNullIfEmpty(details.spouseFirstName),
  spouseMiddleName: toNullIfEmpty(details.spouseMiddleName),
  spouseLastName: toNullIfEmpty(details.spouseLastName),
  spouseNickname: toNullIfEmpty(details.spouseNickname),
  spouseMobile: toNullIfEmpty(details.spouseMobile),
  spouseNationality: toNullIfEmpty(details.spouseNationality),
  spouseAcrNo: toNullIfEmpty(details.spouseAcrNo),
  spouseAge: toNumberOrNull(details.spouseAge),
  spouseBirthdate: toDateOrNull(details.spouseBirthdate),
  spouseBirthplace: toNullIfEmpty(details.spouseBirthplace),
  spouseStreet: toNullIfEmpty(details.spouseStreet),
  spouseBrgy: toNullIfEmpty(details.spouseBrgy),
  spouseCity: toNullIfEmpty(details.spouseCity),
  spouseZip: toNullIfEmpty(details.spouseZip),
  spouseTel: toNullIfEmpty(details.spouseTel)
});

const buildMonthlyIncomePayload = (details = {}) => ({
  sourceOfFund: toNullIfEmpty(details.sourceOfFund),
  incomeOthersSpecify: toNullIfEmpty(details.incomeOthersSpecify),
  salary: toNumberOrNull(details.salary),
  businessIncome: toNumberOrNull(details.businessIncome),
  otherIncome: toNumberOrNull(details.otherIncome),
  grossIncome: toNumberOrNull(details.grossIncome)
});

const buildPersonalReferencesPayload = (details = {}) => ({
  referenceName: toNullIfEmpty(details.referenceName),
  referenceStreet: toNullIfEmpty(details.referenceStreet),
  referenceBrgy: toNullIfEmpty(details.referenceBrgy),
  referenceCity: toNullIfEmpty(details.referenceCity),
  referenceProvince: toNullIfEmpty(details.referenceProvince),
  referenceZip: toNullIfEmpty(details.referenceZip),
  referenceContact: toNullIfEmpty(details.referenceContact),
  referenceRelationship: toNullIfEmpty(details.referenceRelationship)
});

const syncOptionalSection = async ({
  Model,
  existingRecord,
  applicationId,
  data,
  buildPayload,
  transaction
}) => {
  const hasData = hasMeaningfulValue(data);

  if (!hasData) {
    if (existingRecord) {
      await existingRecord.destroy({ transaction });
    }
    return null;
  }

  const payload = buildPayload(data);
  if (existingRecord) {
    await existingRecord.update(payload, { transaction });
    return existingRecord;
  }

  return Model.create(
    {
      applicationId,
      ...payload
    },
    { transaction }
  );
};

const getApplications = async (req, res) => {
  try {
    const applications = await Application.findAll({
      include: includeApplicationRelations,
      order: [['createdAt', 'DESC']]
    });

    return res.json({
      success: true,
      data: applications.map(formatApplicationSummary)
    });
  } catch (error) {
    console.error('Error fetching applications:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch applications'
    });
  }
};

const getApplicationById = async (req, res) => {
  try {
    const { id } = req.params;
    const application = await Application.findByPk(id, {
      include: includeApplicationRelations
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    return res.json({
      success: true,
      data: formatApplicationDetails(application)
    });
  } catch (error) {
    console.error('Error fetching application details:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch application details'
    });
  }
};

const createApplication = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const {
      referralInfo = {},
      motorcycleDetails = {},
      personalDetails = {},
      addressDetails = {},
      beneficialOwnerDetails = {},
      businessEmploymentDetails = {},
      spouseDetails = {},
      monthlyIncomeComputation = {},
      personalReferences = {}
    } = req.body || {};

    if (!motorcycleDetails.motorcycleId) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Motorcycle selection is required.'
      });
    }

    if (!motorcycleDetails.paymentMethod) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Payment method is required.'
      });
    }

    const application = await Application.create(
      { is_archive: false },
      { transaction }
    );

    await ApplicationReferralInfo.create(
      {
        applicationId: application.id,
        ...buildReferralInfoPayload(referralInfo)
      },
      { transaction }
    );

    await ApplicationMotorcycle.create(
      {
        applicationId: application.id,
        motorcycleId: motorcycleDetails.motorcycleId
      },
      { transaction }
    );

    await ApplicationBilling.create(
      {
        applicationId: application.id,
        ...buildBillingPayload(motorcycleDetails)
      },
      { transaction }
    );

    if (hasMeaningfulValue(personalDetails)) {
      await ApplicationPersonalDetails.create(
        {
          applicationId: application.id,
          ...buildPersonalDetailsPayload(personalDetails)
        },
        { transaction }
      );
    }

    if (hasMeaningfulValue(addressDetails)) {
      await ApplicationAddressDetails.create(
        {
          applicationId: application.id,
          ...buildAddressDetailsPayload(addressDetails)
        },
        { transaction }
      );
    }

    if (hasMeaningfulValue(beneficialOwnerDetails)) {
      await ApplicationBeneficialOwnerDetails.create(
        {
          applicationId: application.id,
          ...buildBeneficialOwnerPayload(beneficialOwnerDetails)
        },
        { transaction }
      );
    }

    if (hasMeaningfulValue(businessEmploymentDetails)) {
      await ApplicationBusinessEmploymentDetails.create(
        {
          applicationId: application.id,
          ...buildBusinessEmploymentPayload(businessEmploymentDetails)
        },
        { transaction }
      );
    }

    if (hasMeaningfulValue(spouseDetails)) {
      await ApplicationSpouseDetails.create(
        {
          applicationId: application.id,
          ...buildSpouseDetailsPayload(spouseDetails)
        },
        { transaction }
      );
    }

    if (hasMeaningfulValue(monthlyIncomeComputation)) {
      await ApplicationMonthlyIncomeComputation.create(
        {
          applicationId: application.id,
          ...buildMonthlyIncomePayload(monthlyIncomeComputation)
        },
        { transaction }
      );
    }

    if (hasMeaningfulValue(personalReferences)) {
      await ApplicationPersonalReferences.create(
        {
          applicationId: application.id,
          ...buildPersonalReferencesPayload(personalReferences)
        },
        { transaction }
      );
    }

    await transaction.commit();

    const created = await Application.findByPk(application.id, {
      include: includeApplicationRelations
    });

    const applicantName = formatApplicantName(
      created.personalDetails,
      created.referralInfo?.name
    );

    await recordLogFromRequest(req, {
      title: 'Application Created',
      description: `Added application for ${applicantName}`,
      metadata: {
        action: 'create_application',
        applicationId: created.id,
        borrowerType: created.referralInfo?.borrowerType || null,
        loanType: created.referralInfo?.loanType || null,
        paymentMethod:
          created.billing?.payment_method || motorcycleDetails.paymentMethod,
        motorcycleId: motorcycleDetails.motorcycleId
      }
    });

    return res.json({
      success: true,
      message: 'Application created successfully',
      data: formatApplicationSummary(created)
    });
  } catch (error) {
    await transaction.rollback();
    console.error('Error creating application:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create application'
    });
  }
};

const updateApplication = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const application = await Application.findByPk(id, {
      include: includeApplicationRelations,
      transaction,
      lock: transaction.LOCK.UPDATE
    });

    if (!application) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    const {
      referralInfo = {},
      motorcycleDetails = {},
      personalDetails = {},
      addressDetails = {},
      beneficialOwnerDetails = {},
      businessEmploymentDetails = {},
      spouseDetails = {},
      monthlyIncomeComputation = {},
      personalReferences = {}
    } = req.body || {};

    if (!motorcycleDetails.motorcycleId) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Motorcycle selection is required.'
      });
    }

    if (!motorcycleDetails.paymentMethod) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Payment method is required.'
      });
    }

    const referralPayload = buildReferralInfoPayload(referralInfo);
    if (application.referralInfo) {
      await application.referralInfo.update(referralPayload, { transaction });
    } else {
      await ApplicationReferralInfo.create(
        {
          applicationId: application.id,
          ...referralPayload
        },
        { transaction }
      );
    }

    if (application.applicationMotorcycle) {
      await application.applicationMotorcycle.update(
        {
          motorcycleId: motorcycleDetails.motorcycleId
        },
        { transaction }
      );
    } else {
      await ApplicationMotorcycle.create(
        {
          applicationId: application.id,
          motorcycleId: motorcycleDetails.motorcycleId
        },
        { transaction }
      );
    }

    const billingPayload = buildBillingPayload(motorcycleDetails);
    if (application.billing) {
      await application.billing.update(billingPayload, { transaction });
    } else {
      await ApplicationBilling.create(
        {
          applicationId: application.id,
          ...billingPayload
        },
        { transaction }
      );
    }

    await syncOptionalSection({
      Model: ApplicationPersonalDetails,
      existingRecord: application.personalDetails,
      applicationId: application.id,
      data: personalDetails,
      buildPayload: buildPersonalDetailsPayload,
      transaction
    });

    await syncOptionalSection({
      Model: ApplicationAddressDetails,
      existingRecord: application.addressDetails,
      applicationId: application.id,
      data: addressDetails,
      buildPayload: buildAddressDetailsPayload,
      transaction
    });

    await syncOptionalSection({
      Model: ApplicationBeneficialOwnerDetails,
      existingRecord: application.beneficialOwnerDetails,
      applicationId: application.id,
      data: beneficialOwnerDetails,
      buildPayload: buildBeneficialOwnerPayload,
      transaction
    });

    await syncOptionalSection({
      Model: ApplicationBusinessEmploymentDetails,
      existingRecord: application.businessEmploymentDetails,
      applicationId: application.id,
      data: businessEmploymentDetails,
      buildPayload: buildBusinessEmploymentPayload,
      transaction
    });

    await syncOptionalSection({
      Model: ApplicationSpouseDetails,
      existingRecord: application.spouseDetails,
      applicationId: application.id,
      data: spouseDetails,
      buildPayload: buildSpouseDetailsPayload,
      transaction
    });

    await syncOptionalSection({
      Model: ApplicationMonthlyIncomeComputation,
      existingRecord: application.monthlyIncome,
      applicationId: application.id,
      data: monthlyIncomeComputation,
      buildPayload: buildMonthlyIncomePayload,
      transaction
    });

    await syncOptionalSection({
      Model: ApplicationPersonalReferences,
      existingRecord: application.personalReferences,
      applicationId: application.id,
      data: personalReferences,
      buildPayload: buildPersonalReferencesPayload,
      transaction
    });

    await transaction.commit();

    const updated = await Application.findByPk(id, {
      include: includeApplicationRelations
    });

    const applicantName = formatApplicantName(
      updated.personalDetails,
      updated.referralInfo?.name
    );

    await recordLogFromRequest(req, {
      title: 'Application Updated',
      description: `Updated application for ${applicantName}`,
      metadata: {
        action: 'update_application',
        applicationId: updated.id,
        borrowerType: updated.referralInfo?.borrowerType || null,
        loanType: updated.referralInfo?.loanType || null,
        paymentMethod:
          updated.billing?.payment_method || motorcycleDetails.paymentMethod,
        motorcycleId: motorcycleDetails.motorcycleId
      }
    });

    return res.json({
      success: true,
      message: 'Application updated successfully',
      data: formatApplicationSummary(updated)
    });
  } catch (error) {
    await transaction.rollback();
    console.error('Error updating application:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update application'
    });
  }
};

module.exports = {
  getApplications,
  getApplicationById,
  createApplication,
  updateApplication
};
