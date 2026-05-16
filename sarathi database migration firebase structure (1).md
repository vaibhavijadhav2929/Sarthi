Yes. Use this as the **recommended final Firebase structure** for both Android app and web admin panel.

Important: Firestore paths must be:

```text
collection / document / collection / document
```

So instead of invalid:

```text
superAdmin/franchises/{franchiseId}
```

use:

```text
superAdmin/main/franchises/{franchiseId}
```

This keeps the web developer’s idea, but makes it valid for Firestore.

**Recommended Structure**
```text
superAdmin/
  main/
    admins/
      {adminId}

    franchises/
      {franchiseId}
        franchiseId
        franchiseName
        ownerName
        ownerUid
        email
        mobile
        city
        address
        gstNumber
        subscriptionPlan
        subscriptionStart
        subscriptionEnd
        totalEmployees
        totalCustomers
        walletBalance
        status
        logo
        banner
        permissions
        createdAt
        updatedAt

        customers/
          {customerId}
            franchiseId
            customerId
            uid
            mobile
            name
            email
            referralCode
            referredBy
            walletBalance
            rewardPoints
            status
            createdAt
            updatedAt

            vehicles/
              {vehicleId}
                franchiseId
                customerId
                vehicleId
                vehicleNumber
                brand
                model
                fuelType
                vehicleType
                currentOdometer
                createdAt
                updatedAt

                odometerReadings/
                  {readingId}

                documents/
                  {documentId}

            walletTransactions/
              {transactionId}

            familyMembers/
              {memberId}

            documentVault/
              {documentId}

        employees/
          {employeeId}
            franchiseId
            employeeId
            fullName
            mobileNumber
            role
            employeeCode
            pin
            active
            joiningDate
            baseSalary
            incentiveEligible
            profilePhotoUrl
            createdAt
            updatedAt

            assignedJobs/
              {jobId}

            performanceLogs/
              {logId}

            targetAssignments/
              {targetId}

            incentiveLogs/
              {logId}

        serviceRequests/
          {requestId}
            franchiseId
            requestId
            customerId
            userId
            customerName
            customerMobile
            vehicleId
            vehicleNumber
            requestType
            serviceType
            serviceTypes
            serviceCodes
            problemType
            issueDescription
            issuePhotoUrl
            vehiclePhotoUrls
            status
            scheduledDate
            scheduledTimeSlot
            assignedEmployeeId
            assignedEmployeeName
            visitCharge
            serviceCharge
            estimatedAmount
            finalAmount
            paymentMode
            paymentStatus
            walletDeducted
            rewardPointsEarned
            createdAt
            updatedAt

            serviceStatusLogs/
              {logId}

        invoices/
          {invoiceId}
            franchiseId
            invoiceId
            requestId
            customerId
            employeeId
            customerName
            customerMobile
            vehicleNumber
            services
            subtotal
            discount
            tax
            totalAmount
            paymentMode
            paymentStatus
            createdAt
            updatedAt

        expenses/
          {expenseId}

        inventory/
          {itemId}

        notifications/
          {notificationId}

        reminders/
          {reminderId}

        analytics/
          daily/
            {yyyyMMdd}
          monthly/
            {yyyyMM}

        offers/
          {offerId}

        feedbacks/
          {feedbackId}

        auditLogs/
          {logId}

        referrals/
          {referralId}

        employeeSummaries/
          {summaryId}

        settings/
          business
          servicePricing
          serviceIntervals
          rechargePlans
          employeeLogin
          homeAdvertisements
          walletRules
          invoiceSettings
          permissions

    subscriptions/
      {subscriptionId}

    globalSettings/
      appConfig
      serviceCatalog
      brandCatalog
      defaultPricing
      defaultRechargePlans
      defaultPermissions

    supportTickets/
      {ticketId}

    appAnalytics/
      daily/
        {yyyyMMdd}
      monthly/
        {yyyyMM}

    announcements/
      {announcementId}
```

**Why This Structure Is Best**
This works for both Android and web because:

```text
Super admin can see all franchises
Franchise owner can see only own franchise
Employees are inside their franchise
Customers are inside their franchise
Service requests are separated by franchise
Invoices, wallet, offers, settings, reports are separated by franchise
Global settings can still be shared across all franchises
```

Your Android app will mostly use this base path:

```text
superAdmin/main/franchises/{currentFranchiseId}
```

Example Android paths:

```text
Customers:
superAdmin/main/franchises/{franchiseId}/customers/{customerId}

Vehicles:
superAdmin/main/franchises/{franchiseId}/customers/{customerId}/vehicles/{vehicleId}

Employees:
superAdmin/main/franchises/{franchiseId}/employees/{employeeId}

Service requests:
superAdmin/main/franchises/{franchiseId}/serviceRequests/{requestId}

Invoices:
superAdmin/main/franchises/{franchiseId}/invoices/{invoiceId}

Offers:
superAdmin/main/franchises/{franchiseId}/offers/{offerId}

Settings:
superAdmin/main/franchises/{franchiseId}/settings/servicePricing
```

**Required Fields**
Every important document should have:

```text
franchiseId
createdAt
updatedAt
status
createdBy
updatedBy
```

For customer-owned records:

```text
franchiseId
customerId
```

For employee records:

```text
franchiseId
employeeId
```

For service requests and invoices:

```text
franchiseId
customerId
employeeId
requestId
```

Even though the document is already inside a franchise path, keep `franchiseId` inside the document. This helps Android queries, web reports, collection group queries, and debugging.

**Old To New Mapping**
Your current app likely uses:

```text
Sarathi/data/users
Sarathi/data/employees
Sarathi/data/serviceRequests
Sarathi/data/serviceBills
Sarathi/data/offers
Sarathi/data/notifications
Sarathi/data/referrals
```

Move them like this:

```text
Sarathi/data/users
-> superAdmin/main/franchises/{franchiseId}/customers

Sarathi/data/users/{uid}/vehicles
-> superAdmin/main/franchises/{franchiseId}/customers/{uid}/vehicles

Sarathi/data/employees
-> superAdmin/main/franchises/{franchiseId}/employees

Sarathi/data/serviceRequests
-> superAdmin/main/franchises/{franchiseId}/serviceRequests

Sarathi/data/serviceBills
-> superAdmin/main/franchises/{franchiseId}/invoices

Sarathi/data/offers
-> superAdmin/main/franchises/{franchiseId}/offers

Sarathi/data/notifications
-> superAdmin/main/franchises/{franchiseId}/notifications

Sarathi/data/referrals
-> superAdmin/main/franchises/{franchiseId}/referrals

Sarathi/data/servicePricing/active
-> superAdmin/main/franchises/{franchiseId}/settings/servicePricing

Sarathi/data/serviceIntervals/default
-> superAdmin/main/franchises/{franchiseId}/settings/serviceIntervals

Sarathi/data/rechargePlanConfig/active
-> superAdmin/main/franchises/{franchiseId}/settings/rechargePlans

Sarathi/data/homeAdvertisements/active
-> superAdmin/main/franchises/{franchiseId}/settings/homeAdvertisements

Sarathi/data/employeeLoginConfig/access
-> superAdmin/main/franchises/{franchiseId}/settings/employeeLogin
```

**Firebase Storage Structure**
Also update Firebase Storage. Use:

```text
franchises/{franchiseId}/customers/{customerId}/profile/profile.jpg
franchises/{franchiseId}/customers/{customerId}/documentVault/{documentType}
franchises/{franchiseId}/customers/{customerId}/vehicles/{vehicleId}/documents/{documentType}
franchises/{franchiseId}/serviceRequests/{requestId}/issuePhotos/{photoId}
franchises/{franchiseId}/serviceRequests/{requestId}/completionPhotos/{photoId}
franchises/{franchiseId}/employees/{employeeId}/profile/profile.jpg
franchises/{franchiseId}/branding/logo
franchises/{franchiseId}/branding/banner
```

This prevents one franchise’s uploaded documents/photos from mixing with another franchise.

**Required Android Changes**
In Android, create one central franchise path manager.

Conceptually:

```java
superAdmin/main/franchises/{franchiseId}
```

Then all Firestore calls should use that franchise document as base.

You need to update:

```text
FirestoreManager
FirestoreHelper
WalletEngine
OdometerEngine
IncentiveEngine
DocumentVaultManager
VehicleDocumentManager
ProfilePhotoManager
ServiceJobActivity photo uploads
```

Main rule:

```text
No Android feature should read/write directly from old Sarathi/data path.
No Android feature should create service/customer/employee/wallet data without franchiseId.
```

**Required Web Panel Changes**
The web panel should use:

```text
superAdmin/main/franchises/{franchiseId}
```

Super admin dashboard reads:

```text
superAdmin/main/franchises
superAdmin/main/subscriptions
superAdmin/main/supportTickets
superAdmin/main/appAnalytics
```

Franchise owner dashboard reads only:

```text
superAdmin/main/franchises/{franchiseId}
```

**Indexes Required**
Create indexes for:

```text
franchises: status + createdAt
customers: mobile
customers: status + createdAt
employees: employeeCode + active
employees: mobileNumber + active
serviceRequests: status + createdAt
serviceRequests: customerId + createdAt
serviceRequests: assignedEmployeeId + status
serviceRequests: paymentStatus + createdAt
invoices: customerId + createdAt
invoices: paymentStatus + createdAt
notifications: customerId + createdAt
vehicles collectionGroup: franchiseId + vehicleNumber
```

**Safe Migration Rule**
First create one franchise:

```text
superAdmin/main/franchises/main
```

Put all current app data under `main`.

Then Android app will work normally like before, but internally it will use:

```text
currentFranchiseId = "main"
```

After that, you can create more franchises.

This is the safest path:

```text
Step 1: Backup old Sarathi/data
Step 2: Create superAdmin/main/franchises/main
Step 3: Copy old data into main franchise
Step 4: Update Android paths
Step 5: Update web panel paths
Step 6: Test all old features with main franchise
Step 7: Test with second franchise
Step 8: Stop using old Sarathi/data
```

Final recommendation: use this exact base path everywhere:

```text
superAdmin/main/franchises/{franchiseId}
```

That gives you franchise compatibility without breaking Android and web panel structure.