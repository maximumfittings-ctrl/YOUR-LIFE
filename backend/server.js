import express from 'express';
import { loadEnvFile } from 'node:process';
try { loadEnvFile(new URL('./.env', import.meta.url)); } catch (error) { if (error.code !== 'ENOENT') throw error; }
const { prisma, isDbConfigured } = await import('./src/db.js');
const { serviceRequestsRouter } = await import('./src/serviceRequests/router.js');
const { listServiceNotifications, markServiceNotificationRead, syncServiceProfile } = await import('./src/serviceRequests/integration.js');
const PORT = Number(process.env.PORT) || 3000;
function todayIST() {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
    const m = parts.find((p) => p.type === 'month')?.value ?? '11';
    const d = parts.find((p) => p.type === 'day')?.value ?? '27';
    return `${y}-${m}-${d}`;
}
function nowIso() {
    return new Date().toISOString();
}
function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
function createInitialDemoStore() {
    const t0 = nowIso();
    const today = todayIST();
    const users = {
        demo_user_ananya: {
            uid: 'demo_user_ananya',
            displayName: 'Ananya Sharma (Receiver)',
            accountType: 'user',
            marketplaceRoles: ['receiver', 'user'],
            locality: 'Naigaon East',
            serviceCategories: [],
            servicePresence: 'present',
            securityPresence: 'absent',
            behaviourRatingAvg: 4.9,
            behaviourRatingCount: 7,
            likesCount: 14,
            bio: 'Resident in Naigaon East. Keeps a structured daily household diary and hires verified local helpers.',
            nearbyOptIn: true,
            shareFitnessPublic: true,
            fitnessSummary: 'Morning walk 6,500 steps/day · Community yoga',
            createdAt: t0,
            updatedAt: t0,
        },
        demo_provider_a: {
            uid: 'demo_provider_a',
            displayName: 'Ramesh Patil (Provider A)',
            accountType: 'provider',
            marketplaceRoles: ['provider'],
            locality: 'Naigaon East',
            serviceCategories: ['Domestic Help', 'Cleaning', 'Plumbing'],
            servicePresence: 'present',
            securityPresence: 'absent',
            behaviourRatingAvg: 2.0,
            behaviourRatingCount: 1,
            likesCount: 22,
            bio: 'Experienced home helper and maintenance specialist serving Naigaon East and Vasai East.',
            nearbyOptIn: true,
            shareFitnessPublic: false,
            fitnessSummary: '',
            createdAt: t0,
            updatedAt: t0,
        },
        demo_provider_b: {
            uid: 'demo_provider_b',
            displayName: 'Sunita Verma (Provider B)',
            accountType: 'provider',
            marketplaceRoles: ['provider'],
            locality: 'Naigaon East',
            serviceCategories: ['Domestic Help', 'Cooking', 'Residential Security'],
            servicePresence: 'present',
            securityPresence: 'present',
            behaviourRatingAvg: 4.8,
            behaviourRatingCount: 19,
            likesCount: 31,
            bio: 'Punctual domestic help, elder care, and society safety patrol coordinator in Naigaon East.',
            nearbyOptIn: true,
            shareFitnessPublic: true,
            fitnessSummary: 'Active 10,000 steps/day · Certified first-aid responder',
            createdAt: t0,
            updatedAt: t0,
        },
        demo_owner_deshmukh: {
            uid: 'demo_owner_deshmukh',
            displayName: 'Vikram Deshmukh (Owner)',
            accountType: 'user',
            marketplaceRoles: ['owner', 'user'],
            locality: 'Naigaon East',
            serviceCategories: [],
            servicePresence: 'absent',
            securityPresence: 'absent',
            behaviourRatingAvg: 4.7,
            behaviourRatingCount: 5,
            likesCount: 9,
            bio: 'Direct flat owner in Naigaon East & Vasai. Zero brokerage direct family rentals.',
            nearbyOptIn: false,
            shareFitnessPublic: false,
            fitnessSummary: '',
            createdAt: t0,
            updatedAt: t0,
        },
        demo_agent_mehta: {
            uid: 'demo_agent_mehta',
            displayName: 'Karan Mehta Estates (Agent)',
            accountType: 'provider',
            marketplaceRoles: ['agent', 'provider'],
            locality: 'Naigaon East',
            serviceCategories: ['Real Estate', 'Rental Verification'],
            servicePresence: 'present',
            securityPresence: 'absent',
            behaviourRatingAvg: 4.5,
            behaviourRatingCount: 12,
            likesCount: 18,
            bio: 'Registered RERA property consultant in Naigaon East. Transparent brokerage disclosure on every offer.',
            nearbyOptIn: true,
            shareFitnessPublic: false,
            fitnessSummary: '',
            createdAt: t0,
            updatedAt: t0,
        },
        demo_tenant_rohit: {
            uid: 'demo_tenant_rohit',
            displayName: 'Rohit Kulkarni (Tenant)',
            accountType: 'user',
            marketplaceRoles: ['tenant', 'receiver'],
            locality: 'Naigaon East',
            serviceCategories: [],
            servicePresence: 'absent',
            securityPresence: 'absent',
            behaviourRatingAvg: 4.8,
            behaviourRatingCount: 3,
            likesCount: 6,
            bio: 'IT professional looking for a quiet 1BHK near Naigaon East station.',
            nearbyOptIn: true,
            shareFitnessPublic: true,
            fitnessSummary: 'Evening runner 5km',
            createdAt: t0,
            updatedAt: t0,
        },
    };
    const privateInfo = {
        demo_user_ananya: {
            uid: 'demo_user_ananya',
            email: 'ananya.demo@life-yourlife.in',
            phone: '+91 98201 11223',
            homeAddress: 'B-304, Green Park CHS, Naigaon East, Palghar 401208',
            cibilConsentEnabled: false,
            cibilIntegrationStatus: 'disabled_unconfigured',
            connectedDevices: [
                { id: 'dev_1', name: 'Pixel 8a (Primary)', platform: 'Android Web', lastActiveAt: t0, nearbyEnabled: true },
                { id: 'dev_2', name: 'Home Tablet', platform: 'Chrome OS', lastActiveAt: t0, nearbyEnabled: false },
            ],
            updatedAt: t0,
        },
        demo_provider_a: {
            uid: 'demo_provider_a',
            email: 'ramesh.demo@life-yourlife.in',
            phone: '+91 98202 22334',
            homeAddress: 'Room 12, Tivri Road, Naigaon East',
            cibilConsentEnabled: false,
            cibilIntegrationStatus: 'disabled_unconfigured',
            connectedDevices: [
                { id: 'dev_pa1', name: 'Redmi Note 13', platform: 'Android Web', lastActiveAt: t0, nearbyEnabled: true },
            ],
            updatedAt: t0,
        },
        demo_provider_b: {
            uid: 'demo_provider_b',
            email: 'sunita.demo@life-yourlife.in',
            phone: '+91 98203 33445',
            homeAddress: 'Chawl 4, Juchandra, Naigaon East',
            cibilConsentEnabled: false,
            cibilIntegrationStatus: 'disabled_unconfigured',
            connectedDevices: [
                { id: 'dev_pb1', name: 'Samsung Galaxy A35', platform: 'Android Web', lastActiveAt: t0, nearbyEnabled: true },
            ],
            updatedAt: t0,
        },
        demo_owner_deshmukh: {
            uid: 'demo_owner_deshmukh',
            email: 'vikram.owner@life-yourlife.in',
            phone: '+91 98204 44556',
            homeAddress: 'Flat 402, Sai Enclave, Naigaon East',
            cibilConsentEnabled: false,
            cibilIntegrationStatus: 'disabled_unconfigured',
            connectedDevices: [
                { id: 'dev_o1', name: 'iPhone 15', platform: 'iOS Safari', lastActiveAt: t0, nearbyEnabled: false },
            ],
            updatedAt: t0,
        },
        demo_agent_mehta: {
            uid: 'demo_agent_mehta',
            email: 'karan.agent@life-yourlife.in',
            phone: '+91 98205 55667',
            homeAddress: 'Shop 7, Station Road, Naigaon East',
            cibilConsentEnabled: false,
            cibilIntegrationStatus: 'disabled_unconfigured',
            connectedDevices: [
                { id: 'dev_ag1', name: 'OnePlus 12R', platform: 'Android Web', lastActiveAt: t0, nearbyEnabled: true },
            ],
            updatedAt: t0,
        },
        demo_tenant_rohit: {
            uid: 'demo_tenant_rohit',
            email: 'rohit.tenant@life-yourlife.in',
            phone: '+91 98206 66778',
            homeAddress: 'PG Room 3, Mira Road East',
            cibilConsentEnabled: false,
            cibilIntegrationStatus: 'disabled_unconfigured',
            connectedDevices: [
                { id: 'dev_t1', name: 'MacBook Air + Android', platform: 'Web', lastActiveAt: t0, nearbyEnabled: true },
            ],
            updatedAt: t0,
        },
    };
    const diaryEntries = [
        {
            id: 'diary_ananya_private_1',
            ownerId: 'demo_user_ananya',
            title: 'रसोई और बालकनी की सफ़ाई (Kitchen & Balcony Deep Clean)',
            entryType: 'household',
            date: today,
            time: '10:30',
            description: 'Need 1 hour of domestic help for kitchen shelves and balcony wash in Naigaon East.',
            privateNotes: 'Keep spare brass cleaner inside upper shelf. Doorbell PIN is private.',
            reminderAt: `${today} 10:00`,
            status: 'pending',
            sourceType: 'my_post',
            linkedListingId: 'list_naigaon_help',
            createdAt: t0,
            updatedAt: t0,
        },
        {
            id: 'diary_ananya_private_2',
            ownerId: 'demo_user_ananya',
            title: 'निजी बैंक पासबुक अपडेट (Private Bank Passbook Check)',
            entryType: 'task',
            date: today,
            time: '16:00',
            description: 'Visit branch near Naigaon station.',
            privateNotes: 'Strictly private note: Carry Aadhaar photocopy and locker key.',
            status: 'pending',
            sourceType: 'private',
            createdAt: t0,
            updatedAt: t0,
        },
        {
            id: 'diary_provider_b_1',
            ownerId: 'demo_provider_b',
            title: 'Morning Gate & Society Walk Check',
            entryType: 'booking',
            date: today,
            time: '08:00',
            description: 'Daily safety round at Green Park CHS.',
            privateNotes: 'Private note: Check logbook battery.',
            status: 'completed',
            sourceType: 'private',
            createdAt: t0,
            updatedAt: t0,
        },
    ];
    const listings = [
        {
            id: 'list_naigaon_help',
            authorId: 'demo_user_ananya',
            authorName: 'Ananya Sharma (Receiver)',
            authorAccountType: 'user',
            authorRoleLabel: 'Receiver',
            listingType: 'service_needed',
            title: '1 Hour Domestic Help Needed — Naigaon East',
            category: 'Domestic Help',
            description: 'Looking for punctual domestic help for 1 hour kitchen & balcony cleaning in Naigaon East.',
            locality: 'Naigaon East',
            preferredDate: today,
            preferredTime: '11:00',
            photoUrls: ['/src/assets/images/service_domestic_help_1795762837414.jpg'],
            pricingBasis: 'hourly',
            budgetAmount: 300,
            expectedDurationHours: 1,
            revision: 1,
            editsUsed: 0,
            editsRemaining: 3,
            status: 'open',
            locked: false,
            createdAt: t0,
            updatedAt: t0,
        },
        {
            id: 'list_1bhk_needed',
            authorId: 'demo_tenant_rohit',
            authorName: 'Rohit Kulkarni (Tenant)',
            authorAccountType: 'user',
            authorRoleLabel: 'Tenant',
            listingType: 'property_needed',
            title: '1BHK चाहिए — Naigaon East Station के पास',
            category: 'Rental Property',
            description: 'Working professional seeking clean 1BHK flat for rent in Naigaon East near railway station.',
            locality: 'Naigaon East',
            preferredDate: '2026-12-01',
            preferredTime: '17:00',
            photoUrls: ['/src/assets/images/property_1bhk_apartment_1795762838073.jpg'],
            pricingBasis: 'monthly_rent',
            budgetAmount: 11500,
            bhk: '1BHK',
            monthlyRent: 11500,
            depositAmount: 35000,
            moveInDate: '2026-12-05',
            availabilityStatus: 'soon',
            revision: 1,
            editsUsed: 0,
            editsRemaining: 3,
            status: 'open',
            locked: false,
            createdAt: t0,
            updatedAt: t0,
        },
        {
            id: 'list_1bhk_available',
            authorId: 'demo_owner_deshmukh',
            authorName: 'Vikram Deshmukh (Owner)',
            authorAccountType: 'user',
            authorRoleLabel: 'Owner',
            listingType: 'property_available',
            title: 'Sunlit 1BHK Flat for Rent — Naigaon East',
            category: 'Rental Property',
            description: 'East-facing 1BHK with balcony, 24x7 water, and society security. Direct owner listing.',
            locality: 'Naigaon East',
            preferredDate: '2026-12-01',
            preferredTime: '11:00',
            photoUrls: ['/src/assets/images/property_1bhk_apartment_1795762838073.jpg'],
            pricingBasis: 'monthly_rent',
            budgetAmount: 12000,
            bhk: '1BHK',
            monthlyRent: 12000,
            depositAmount: 40000,
            brokerageAmount: 0,
            brokerageDisclosed: true,
            availabilityStatus: 'available',
            moveInDate: '2026-12-01',
            revision: 1,
            editsUsed: 0,
            editsRemaining: 3,
            status: 'open',
            locked: false,
            createdAt: t0,
            updatedAt: t0,
        },
        {
            id: 'list_security_avail',
            authorId: 'demo_provider_b',
            authorName: 'Sunita Verma (Provider B)',
            authorAccountType: 'provider',
            authorRoleLabel: 'Provider',
            listingType: 'service_available',
            title: 'Night Society Gate & Home Safety Check',
            category: 'Security',
            description: 'Verified patrol and residential watch shift in Naigaon East & Vasai.',
            locality: 'Naigaon East',
            preferredDate: today,
            preferredTime: '21:00',
            photoUrls: ['/src/assets/images/security_community_watch_1795762838794.jpg'],
            pricingBasis: 'hourly',
            budgetAmount: 400,
            expectedDurationHours: 2,
            revision: 1,
            editsUsed: 0,
            editsRemaining: 3,
            status: 'open',
            locked: false,
            createdAt: t0,
            updatedAt: t0,
        },
    ];
    const listingExactAddresses = {
        list_naigaon_help: 'Flat B-304, Green Park CHS, Sector 2, Naigaon East, Palghar 401208',
        list_1bhk_needed: 'Preferred: Within 800m of Naigaon East Station',
        list_1bhk_available: 'Flat 402, Sai Enclave, Near Sunteck WestWorld, Naigaon East 401208',
        list_security_avail: 'Juchandra Patrol Beat 2, Naigaon East',
    };
    const bids = [
        {
            id: 'bid_provider_a_naigaon',
            listingId: 'list_naigaon_help',
            listingAuthorId: 'demo_user_ananya',
            bidderId: 'demo_provider_a',
            bidderName: 'Ramesh Patil (Provider A)',
            bidderRoleLabel: 'Provider',
            bidderRatingAvg: 2.0,
            priceAmount: 290,
            priceBasis: 'hourly',
            additionalCharges: 0,
            availabilityText: 'Available today 11:00 AM',
            scopeOfWork: 'Kitchen counter, sink & balcony sweep/mop for 1 hour.',
            editsUsed: 0,
            editsRemaining: 3,
            listingRevisionAtSubmission: 1,
            confirmedRevision: 1,
            reconfirmationNeeded: false,
            status: 'confirmed',
            revisionHistory: [{ revision: 1, priceAmount: 290, status: 'confirmed', updatedAt: t0 }],
            createdAt: t0,
            updatedAt: t0,
        },
        {
            id: 'bid_provider_b_naigaon',
            listingId: 'list_naigaon_help',
            listingAuthorId: 'demo_user_ananya',
            bidderId: 'demo_provider_b',
            bidderName: 'Sunita Verma (Provider B)',
            bidderRoleLabel: 'Provider',
            bidderRatingAvg: 4.8,
            priceAmount: 250,
            priceBasis: 'hourly',
            additionalCharges: 0,
            availabilityText: 'Available today 11:00 AM sharp',
            scopeOfWork: 'Complete kitchen deep wipe, utensils tidy & balcony wash (1 hr).',
            editsUsed: 0,
            editsRemaining: 3,
            listingRevisionAtSubmission: 1,
            confirmedRevision: 1,
            reconfirmationNeeded: false,
            status: 'confirmed',
            revisionHistory: [{ revision: 1, priceAmount: 250, status: 'confirmed', updatedAt: t0 }],
            createdAt: t0,
            updatedAt: t0,
        },
        {
            id: 'bid_owner_1bhk_offer',
            listingId: 'list_1bhk_needed',
            listingAuthorId: 'demo_tenant_rohit',
            bidderId: 'demo_owner_deshmukh',
            bidderName: 'Vikram Deshmukh (Owner)',
            bidderRoleLabel: 'Owner',
            bidderRatingAvg: 4.7,
            brokerageDisclosed: true,
            brokerageDetails: 'Direct Owner — ₹0 Brokerage',
            priceAmount: 11000,
            priceBasis: 'monthly_rent',
            additionalCharges: 0,
            depositAmount: 35000,
            brokerageAmount: 0,
            moveInDate: '2026-12-01',
            availabilityText: 'Ready to move in Dec 1',
            scopeOfWork: '1BHK 580 sq.ft., 6 min walk to Naigaon East station, modular kitchen.',
            editsUsed: 0,
            editsRemaining: 3,
            listingRevisionAtSubmission: 1,
            confirmedRevision: 1,
            reconfirmationNeeded: false,
            status: 'confirmed',
            revisionHistory: [{ revision: 1, priceAmount: 11000, status: 'confirmed', updatedAt: t0 }],
            createdAt: t0,
            updatedAt: t0,
        },
        {
            id: 'bid_agent_1bhk_offer',
            listingId: 'list_1bhk_needed',
            listingAuthorId: 'demo_tenant_rohit',
            bidderId: 'demo_agent_mehta',
            bidderName: 'Karan Mehta Estates (Agent)',
            bidderRoleLabel: 'Agent',
            bidderRatingAvg: 4.5,
            brokerageDisclosed: true,
            brokerageDetails: 'Registered Agent · 1 month rent brokerage (₹10,500) disclosed upfront',
            priceAmount: 10500,
            priceBasis: 'monthly_rent',
            additionalCharges: 0,
            depositAmount: 30000,
            brokerageAmount: 10500,
            moveInDate: '2026-12-03',
            availabilityText: 'Inspection available today 5 PM',
            scopeOfWork: '1BHK near Tivri Cross, piped gas, lift, and police verification assistance.',
            editsUsed: 0,
            editsRemaining: 3,
            listingRevisionAtSubmission: 1,
            confirmedRevision: 1,
            reconfirmationNeeded: false,
            status: 'confirmed',
            revisionHistory: [{ revision: 1, priceAmount: 10500, status: 'confirmed', updatedAt: t0 }],
            createdAt: t0,
            updatedAt: t0,
        },
    ];
    const bookings = [
        {
            id: 'book_sample_completed',
            listingId: 'list_past_plumbing',
            bidId: 'bid_past_plumbing',
            authorId: 'demo_user_ananya',
            authorName: 'Ananya Sharma (Receiver)',
            counterpartyId: 'demo_provider_a',
            counterpartyName: 'Ramesh Patil (Provider A)',
            listingType: 'service_needed',
            title: 'Kitchen Tap Repair (Completed Sample)',
            locality: 'Naigaon East',
            agreedPrice: 250,
            priceBasis: 'fixed',
            preferredDate: '2026-11-20',
            preferredTime: '14:00',
            status: 'completed',
            createdAt: '2026-11-20T08:30:00.000Z',
            updatedAt: '2026-11-20T10:00:00.000Z',
        },
    ];
    const reviews = [
        {
            id: 'book_sample_completed_demo_user_ananya',
            bookingId: 'book_sample_completed',
            listingId: 'list_past_plumbing',
            authorId: 'demo_user_ananya',
            authorName: 'Ananya Sharma (Receiver)',
            targetUserId: 'demo_provider_a',
            targetUserName: 'Ramesh Patil (Provider A)',
            stars: 2,
            behaviourComment: 'Arrived 25 minutes late without prior update, though work was completed.',
            communicationNote: 'Could improve advance message',
            punctualityNote: 'Delayed arrival',
            createdAt: '2026-11-20T11:00:00.000Z',
            updatedAt: '2026-11-20T11:00:00.000Z',
        },
    ];
    const newsAlerts = [
        {
            id: 'news_demo_scam_1',
            tab: 'scam_alerts',
            title: 'Fake Electricity Disconnection SMS Alert (Demo Sample)',
            titleHi: 'नकली बिजली कनेक्शन कटने के SMS से सावधान (Demo Sample)',
            summary: 'Residents reported fraudulent messages asking for ₹10 verification via unknown APK links. Never share OTP or install unverified apps.',
            summaryHi: 'अज्ञात लिंक पर ₹10 भुगतान करने वाले फर्जी SMS की शिकायत मिली है। कभी भी OTP या अनजान ऐप डाउनलोड न करें।',
            source: 'Palghar Cyber Cell Advisory (Sample)',
            date: '2026-11-25',
            location: 'Naigaon East / Vasai',
            currentStatus: 'Active Advisory',
            moderationStatus: 'approved',
            submittedBy: 'demo_provider_b',
            isDemoSample: true,
            createdAt: t0,
        },
        {
            id: 'news_demo_missing_1',
            tab: 'missing_persons',
            title: 'Missing Elderly Citizen Notice — Vasai Road (Demo Sample)',
            titleHi: 'गुमशुदा वरिष्ठ नागरिक सूचना — वसई रोड (Demo Sample)',
            summary: 'Fictional sample alert: 72-year-old male wearing cream kurta last seen near Vasai East bus stand. Contact local helpline if spotted.',
            summaryHi: 'फ़िक्शनल डेमो अलर्ट: क्रीम कुर्ता पहने 72 वर्षीय बुजुर्ग वसई पूर्व बस स्टैंड के पास देखे गए थे। दिखने पर स्थानीय हेल्पलाइन को सूचित करें।',
            source: 'Community Watch Desk (Sample)',
            date: '2026-11-24',
            location: 'Vasai East',
            currentStatus: 'Search Ongoing',
            moderationStatus: 'approved',
            submittedBy: 'demo_user_ananya',
            isDemoSample: true,
            createdAt: t0,
        },
        {
            id: 'news_demo_wanted_1',
            tab: 'wanted_notices',
            title: 'Two-Wheeler Theft Suspect Bulletin (Demo Sample)',
            titleHi: 'दोपहिया वाहन चोरी संदिग्ध सूचना (Demo Sample)',
            summary: 'Fictional sample official bulletin requesting CCTV leads from Naigaon station parking area between 8 PM and 10 PM.',
            summaryHi: 'फ़िक्शनल डेमो आधिकारिक सूचना: नायगांव स्टेशन पार्किंग क्षेत्र के CCTV सुराग साझा करने की अपील।',
            source: 'Local Police Bulletin (Sample)',
            date: '2026-11-22',
            location: 'Naigaon Station Road',
            currentStatus: 'Verification Open',
            moderationStatus: 'approved',
            submittedBy: 'demo_provider_b',
            isDemoSample: true,
            createdAt: t0,
        },
        {
            id: 'news_demo_pending_1',
            tab: 'scam_alerts',
            title: 'Unverified QR Parking Sticker Warning — Station Lane (Demo Sample)',
            titleHi: 'स्टेशन लेन पर नकली QR पार्किंग स्टिकर की चेतावनी (Demo Sample)',
            summary: 'Fictional sample pending alert: Member reported suspicious QR code stickers pasted near cycle stand asking for instant UPI deposit.',
            summaryHi: 'फ़िक्शनल लंबित अलर्ट: साइकिल स्टैंड के पास संदिग्ध QR स्टिकर की सूचना मॉडरेशन समीक्षा में है।',
            source: 'Resident Observation (Pending Review)',
            date: '2026-11-26',
            location: 'Naigaon Station West',
            currentStatus: 'Pending Moderation Review',
            moderationStatus: 'pending',
            submittedBy: 'demo_user_ananya',
            isDemoSample: true,
            createdAt: t0,
        },
    ];
    const locationShares = [
        {
            id: 'loc_demo_1',
            requesterId: 'demo_user_ananya',
            requesterName: 'Ananya Sharma (Receiver)',
            targetId: 'demo_tenant_rohit',
            targetName: 'Rohit Kulkarni (Tenant)',
            status: 'requested',
            durationMinutes: 30,
            createdAt: t0,
        },
    ];
    const supportTickets = [
        {
            id: 'sup_demo_1',
            userId: 'demo_user_ananya',
            userName: 'Ananya Sharma (Receiver)',
            category: 'Marketplace Verification',
            subject: 'Verify Provider A arrival timing check',
            description: 'Requested clarity on how arrival window updates appear in Diary.',
            status: 'in_review',
            createdAt: t0,
            updatedAt: t0,
        },
    ];
    return {
        users,
        privateInfo,
        diaryEntries,
        listings,
        listingExactAddresses,
        bids,
        bookings,
        reviews,
        likes: [
            { id: 'demo_provider_b_demo_user_ananya', targetUserId: 'demo_provider_b', actorId: 'demo_user_ananya', createdAt: t0 },
        ],
        comments: [
            {
                id: 'cmt_demo_1',
                targetUserId: 'demo_provider_b',
                authorId: 'demo_user_ananya',
                authorName: 'Ananya Sharma (Receiver)',
                text: 'Very reliable and polite during morning society patrol.',
                createdAt: t0,
                updatedAt: t0,
            },
        ],
        shares: [],
        reports: [],
        blocks: [],
        notifications: [
            {
                id: 'notif_demo_1',
                recipientId: 'demo_user_ananya',
                title: 'Two bids received for Naigaon East help',
                titleHi: 'नायगांव ईस्ट काम के लिए 2 बोलियाँ प्राप्त हुईं',
                message: 'Provider A (₹290) and Provider B (₹250) submitted offers.',
                messageHi: 'Provider A (₹290) और Provider B (₹250) ने बोलियाँ भेजी हैं।',
                type: 'bid_received',
                read: false,
                relatedListingId: 'list_naigaon_help',
                createdAt: t0,
            },
        ],
        locationShares,
        newsAlerts,
        supportTickets,
    };
}
let demoStore = createInitialDemoStore();
let txQueue = Promise.resolve();
function withTxLock(fn) {
    const next = txQueue.then(fn, fn);
    txQueue = next.catch(() => { });
    return next;
}
function recalculateUserRating(userId) {
    const targetReviews = demoStore.reviews.filter((r) => r.targetUserId === userId);
    const user = demoStore.users[userId];
    if (!user)
        return;
    if (targetReviews.length === 0) {
        user.behaviourRatingAvg = 0;
        user.behaviourRatingCount = 0;
    }
    else {
        const sum = targetReviews.reduce((acc, r) => acc + r.stars, 0);
        user.behaviourRatingAvg = Number((sum / targetReviews.length).toFixed(2));
        user.behaviourRatingCount = targetReviews.length;
    }
    user.updatedAt = nowIso();
    // Sync rating badge on open bids
    demoStore.bids.forEach((b) => {
        if (b.bidderId === userId)
            b.bidderRatingAvg = user.behaviourRatingAvg;
    });
}
function isBlockedBetween(userA, userB) {
    return demoStore.blocks.some((blk) => (blk.blockerId === userA && blk.blockedUserId === userB) ||
        (blk.blockerId === userB && blk.blockedUserId === userA));
}
const MODERATOR_DEMO_UIDS = new Set(['demo_provider_b']);
function isDemoModerator(actorId) {
    return Boolean(actorId && MODERATOR_DEMO_UIDS.has(actorId));
}
function sanitizeListingForActor(listing, actorId) {
    const isAuthorized = Boolean(actorId) &&
        (listing.authorId === actorId || listing.assignedBidderId === actorId);
    const copyListing = { ...listing };
    if (isAuthorized) {
        copyListing.exactAddress = demoStore.listingExactAddresses[listing.id] || '';
    }
    else {
        delete copyListing.exactAddress;
    }
    return copyListing;
}
async function startServer() {
    const app = express();
    app.use(express.json({ limit: '10mb' }));
    // -------------------------------------------------------------------------
    // AI Routes (@google/genai server-side only)
    // -------------------------------------------------------------------------
    app.get('/api/health', async (_req, res) => {
        let database = 'not_configured';
        if (isDbConfigured()) {
            try {
                await prisma.$queryRaw`SELECT 1`;
                database = 'connected';
            }
            catch {
                database = 'unreachable';
            }
        }
        res.json({ ok: true, storage: 'memory', database, mode: 'prototype' });
    });
    // Service requests (PostgreSQL via Prisma): raise issue -> notify providers -> accept -> price -> complete
    app.use('/api/service-requests', serviceRequestsRouter);
    app.post('/api/ai/image-search', (req, res) => {
        if (!req.body.imageBase64)
            return res.status(400).json({ error: 'Image payload is required.' });
        res.json({ result: req.body.lang === 'hi' ? 'डेमो परिणाम: चित्र प्राप्त हुआ। वास्तविक चित्र विश्लेषण उपलब्ध नहीं है।' : 'Demo result: image received. Real image analysis is not connected.' });
    });
    app.post('/api/ai/translate', (req, res) => {
        if (typeof req.body.text !== 'string' || !req.body.text.trim())
            return res.status(400).json({ error: 'Text to translate is required.' });
        const samples = { 'hello': 'नमस्ते', 'thank you': 'धन्यवाद', 'नमस्ते': 'Hello', 'धन्यवाद': 'Thank you' };
        res.json({ translatedText: '[Demo] ' + (samples[req.body.text.trim().toLowerCase()] || 'Translation service not connected.') });
    });
    // -------------------------------------------------------------------------
    // Demo Mode Server-Side Transactional API (/api/demo/*)
    // -------------------------------------------------------------------------
    app.post('/api/demo/reset', async (_req, res) => {
        await withTxLock(() => {
            demoStore = createInitialDemoStore();
        });
        res.json({ ok: true });
    });
    app.get('/api/demo/bootstrap', async (req, res) => {
        const actorId = typeof req.query.actorId === 'string' ? req.query.actorId : undefined;
        const nowMs = Date.now();
        // Auto-expire any expired location shares
        demoStore.locationShares.forEach((ls) => {
            if (ls.status === 'active' && ls.expiresAt && new Date(ls.expiresAt).getTime() <= nowMs) {
                ls.status = 'expired';
                delete ls.lat;
                delete ls.lng;
            }
        });
        const mod = isDemoModerator(actorId);
        const usersList = Object.values(demoStore.users).map((u) => {
            const base = !u.shareFitnessPublic && u.uid !== actorId ? { ...u, fitnessSummary: '' } : u;
            return { ...base, isModerator: MODERATOR_DEMO_UIDS.has(u.uid) };
        });
        const myPrivateInfo = actorId ? demoStore.privateInfo[actorId] ?? null : null;
        const myDiary = actorId ? demoStore.diaryEntries.filter((d) => d.ownerId === actorId) : [];
        const listings = demoStore.listings.map((l) => sanitizeListingForActor(l, actorId));
        const myBookings = actorId
            ? demoStore.bookings.filter((b) => b.authorId === actorId || b.counterpartyId === actorId)
            : [];
        const myReports = actorId
            ? mod
                ? demoStore.reports
                : demoStore.reports.filter((r) => r.reporterId === actorId)
            : [];
        const myBlocks = actorId
            ? demoStore.blocks.filter((b) => b.blockerId === actorId)
            : [];
        const myNotifications = actorId
            ? [...demoStore.notifications.filter((n) => n.recipientId === actorId), ...(await listServiceNotifications(actorId))]
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            : [];
        const myLocationShares = actorId
            ? demoStore.locationShares
                .filter((ls) => ls.requesterId === actorId || ls.targetId === actorId)
                .map((ls) => {
                if (ls.status !== 'active') {
                    const copyLs = { ...ls };
                    delete copyLs.lat;
                    delete copyLs.lng;
                    return copyLs;
                }
                return ls;
            })
            : [];
        const mySupportTickets = actorId
            ? mod
                ? demoStore.supportTickets
                : demoStore.supportTickets.filter((s) => s.userId === actorId)
            : [];
        const visibleNews = demoStore.newsAlerts.filter((n) => mod || n.moderationStatus === 'approved' || (actorId && n.submittedBy === actorId));
        res.json({
            isModerator: mod,
            users: usersList,
            privateInfo: myPrivateInfo,
            diaryEntries: myDiary,
            listings,
            bids: demoStore.bids,
            bookings: myBookings,
            reviews: demoStore.reviews,
            likes: demoStore.likes,
            comments: demoStore.comments,
            shares: demoStore.shares,
            reports: myReports,
            blocks: myBlocks,
            notifications: myNotifications,
            locationShares: myLocationShares,
            newsAlerts: visibleNews,
            supportTickets: mySupportTickets,
        });
    });
    // Update Provider Presence (@SERVICE & @SECURITY independently)
    app.post('/api/demo/users/:uid/presence', async (req, res) => {
        const { uid: targetUid } = req.params;
        const { actorId, servicePresence, securityPresence, nearbyOptIn, shareFitnessPublic, fitnessSummary, locality, bio } = req.body;
        if (actorId !== targetUid)
            return res.status(403).json({ error: 'Only account owner can update profile settings.' });
        const result = await withTxLock(() => {
            const user = demoStore.users[targetUid];
            if (!user)
                return null;
            if (servicePresence)
                user.servicePresence = servicePresence;
            if (securityPresence)
                user.securityPresence = securityPresence;
            if (typeof nearbyOptIn === 'boolean')
                user.nearbyOptIn = nearbyOptIn;
            if (typeof shareFitnessPublic === 'boolean')
                user.shareFitnessPublic = shareFitnessPublic;
            if (typeof fitnessSummary === 'string')
                user.fitnessSummary = fitnessSummary.slice(0, 200);
            if (typeof locality === 'string' && locality.trim())
                user.locality = locality.trim().slice(0, 100);
            if (typeof bio === 'string')
                user.bio = bio.slice(0, 500);
            user.updatedAt = nowIso();
            return user;
        });
        if (!result)
            return res.status(404).json({ error: 'User not found.' });
        await syncServiceProfile(targetUid, { servicePresence, locality });
        return res.json(result);
    });
    // Toggle device Nearby setting
    app.post('/api/demo/users/:uid/devices/:deviceId', async (req, res) => {
        const { uid: targetUid, deviceId } = req.params;
        const { actorId, nearbyEnabled } = req.body;
        if (actorId !== targetUid)
            return res.status(403).json({ error: 'Unauthorized.' });
        const priv = demoStore.privateInfo[targetUid];
        if (!priv)
            return res.status(404).json({ error: 'Not found.' });
        const dev = priv.connectedDevices.find((d) => d.id === deviceId);
        if (!dev)
            return res.status(404).json({ error: 'Device not found.' });
        dev.nearbyEnabled = Boolean(nearbyEnabled);
        priv.updatedAt = nowIso();
        return res.json(priv);
    });
    // Diary CRUD (strictly owner-private)
    app.post('/api/demo/diary', async (req, res) => {
        const { actorId, entry } = req.body;
        if (!actorId || !entry?.title)
            return res.status(400).json({ error: 'actorId and title required.' });
        const created = await withTxLock(() => {
            const item = {
                id: uid('diary'),
                ownerId: actorId,
                title: String(entry.title).slice(0, 150),
                entryType: entry.entryType || 'task',
                date: entry.date || todayIST(),
                time: entry.time || '09:00',
                description: String(entry.description || '').slice(0, 1500),
                privateNotes: String(entry.privateNotes || '').slice(0, 1500),
                reminderAt: entry.reminderAt || '',
                status: 'pending',
                sourceType: entry.sourceType || 'private',
                linkedListingId: entry.linkedListingId,
                linkedBidId: entry.linkedBidId,
                createdAt: nowIso(),
                updatedAt: nowIso(),
            };
            demoStore.diaryEntries.unshift(item);
            return item;
        });
        res.json(created);
    });
    app.patch('/api/demo/diary/:id', async (req, res) => {
        const { id } = req.params;
        const { actorId, updates } = req.body;
        const updated = await withTxLock(() => {
            const item = demoStore.diaryEntries.find((d) => d.id === id);
            if (!item)
                return { error: 'Not found', code: 404 };
            if (item.ownerId !== actorId)
                return { error: 'Forbidden: Private diary entry.', code: 403 };
            Object.assign(item, {
                title: updates.title ?? item.title,
                entryType: updates.entryType ?? item.entryType,
                date: updates.date ?? item.date,
                time: updates.time ?? item.time,
                description: updates.description ?? item.description,
                privateNotes: updates.privateNotes ?? item.privateNotes,
                reminderAt: updates.reminderAt ?? item.reminderAt,
                status: updates.status ?? item.status,
                updatedAt: nowIso(),
            });
            return { item };
        });
        if ('error' in updated)
            return res.status(updated.code ?? 400).json({ error: updated.error });
        return res.json(updated.item);
    });
    app.delete('/api/demo/diary/:id', async (req, res) => {
        const { id } = req.params;
        const actorId = String(req.query.actorId || '');
        const result = await withTxLock(() => {
            const idx = demoStore.diaryEntries.findIndex((d) => d.id === id);
            if (idx === -1)
                return { error: 'Not found', code: 404 };
            if (demoStore.diaryEntries[idx].ownerId !== actorId)
                return { error: 'Forbidden', code: 403 };
            demoStore.diaryEntries.splice(idx, 1);
            return { ok: true };
        });
        if ('error' in result)
            return res.status(result.code ?? 400).json({ error: result.error });
        return res.json(result);
    });
    // Create Listing (from Marketplace or Diary "Post to Marketplace")
    app.post('/api/demo/listings', async (req, res) => {
        const { actorId, listing, exactAddress, diaryEntryId } = req.body;
        const author = demoStore.users[actorId];
        if (!author)
            return res.status(401).json({ error: 'Valid account required.' });
        if (!listing?.title || !listing?.locality || !listing?.pricingBasis) {
            return res.status(400).json({ error: 'Title, locality, and pricing basis are required.' });
        }
        const created = await withTxLock(() => {
            const id = uid('list');
            const item = {
                id,
                authorId: author.uid,
                authorName: author.displayName,
                authorAccountType: author.accountType,
                authorRoleLabel: listing.authorRoleLabel || (author.accountType === 'provider' ? 'Provider' : 'Receiver'),
                listingType: listing.listingType || 'service_needed',
                title: String(listing.title).slice(0, 140),
                category: String(listing.category || 'General').slice(0, 60),
                description: String(listing.description || '').slice(0, 2000),
                locality: String(listing.locality).slice(0, 100),
                preferredDate: listing.preferredDate || todayIST(),
                preferredTime: listing.preferredTime || '10:00',
                photoUrls: Array.isArray(listing.photoUrls) ? listing.photoUrls.slice(0, 4) : [],
                pricingBasis: listing.pricingBasis,
                budgetAmount: Number(listing.budgetAmount || 0),
                expectedDurationHours: listing.expectedDurationHours ? Number(listing.expectedDurationHours) : undefined,
                bhk: listing.bhk || undefined,
                monthlyRent: listing.monthlyRent !== undefined ? Number(listing.monthlyRent) : undefined,
                depositAmount: listing.depositAmount !== undefined ? Number(listing.depositAmount) : undefined,
                brokerageAmount: listing.brokerageAmount !== undefined ? Number(listing.brokerageAmount) : undefined,
                brokerageDisclosed: Boolean(listing.brokerageDisclosed),
                availabilityStatus: listing.availabilityStatus || 'available',
                moveInDate: listing.moveInDate || undefined,
                revision: 1,
                editsUsed: 0,
                editsRemaining: 3,
                status: 'open',
                locked: false,
                createdAt: nowIso(),
                updatedAt: nowIso(),
            };
            demoStore.listings.unshift(item);
            if (exactAddress) {
                demoStore.listingExactAddresses[id] = String(exactAddress).slice(0, 300);
            }
            if (diaryEntryId) {
                const d = demoStore.diaryEntries.find((e) => e.id === diaryEntryId && e.ownerId === author.uid);
                if (d) {
                    d.linkedListingId = id;
                    d.sourceType = 'my_post';
                    d.updatedAt = nowIso();
                }
            }
            return sanitizeListingForActor(item, actorId);
        });
        res.json(created);
    });
    // Update & Repost Listing (Three-Edit Rule + 0 edits on identical values)
    app.post('/api/demo/listings/:id/repost', async (req, res) => {
        const { id } = req.params;
        const { actorId, updates, exactAddress } = req.body;
        const result = await withTxLock(() => {
            const listing = demoStore.listings.find((l) => l.id === id);
            if (!listing)
                return { error: 'Listing not found.', code: 404 };
            if (listing.authorId !== actorId)
                return { error: 'Only the listing author can edit.', code: 403 };
            if (listing.locked)
                return { error: 'Listing is locked after winner assignment.', code: 400 };
            const nextTitle = updates.title ?? listing.title;
            const nextCategory = updates.category ?? listing.category;
            const nextDesc = updates.description ?? listing.description;
            const nextLocality = updates.locality ?? listing.locality;
            const nextDate = updates.preferredDate ?? listing.preferredDate;
            const nextTime = updates.preferredTime ?? listing.preferredTime;
            const nextBasis = updates.pricingBasis ?? listing.pricingBasis;
            const nextBudget = updates.budgetAmount !== undefined ? Number(updates.budgetAmount) : listing.budgetAmount;
            const nextHours = updates.expectedDurationHours !== undefined ? Number(updates.expectedDurationHours) : listing.expectedDurationHours;
            const nextBhk = updates.bhk !== undefined ? updates.bhk : listing.bhk;
            const nextRent = updates.monthlyRent !== undefined ? Number(updates.monthlyRent) : listing.monthlyRent;
            const nextDeposit = updates.depositAmount !== undefined ? Number(updates.depositAmount) : listing.depositAmount;
            const nextBrokerage = updates.brokerageAmount !== undefined ? Number(updates.brokerageAmount) : listing.brokerageAmount;
            const nextMoveIn = updates.moveInDate !== undefined ? updates.moveInDate : listing.moveInDate;
            const prevAddr = demoStore.listingExactAddresses[id] || '';
            const nextAddr = exactAddress !== undefined ? String(exactAddress) : prevAddr;
            const changed = nextTitle !== listing.title ||
                nextCategory !== listing.category ||
                nextDesc !== listing.description ||
                nextLocality !== listing.locality ||
                nextDate !== listing.preferredDate ||
                nextTime !== listing.preferredTime ||
                nextBasis !== listing.pricingBasis ||
                nextBudget !== listing.budgetAmount ||
                nextHours !== listing.expectedDurationHours ||
                nextBhk !== listing.bhk ||
                nextRent !== listing.monthlyRent ||
                nextDeposit !== listing.depositAmount ||
                nextBrokerage !== listing.brokerageAmount ||
                nextMoveIn !== listing.moveInDate ||
                nextAddr !== prevAddr;
            if (!changed) {
                return { listing: sanitizeListingForActor(listing, actorId), editsConsumed: 0 };
            }
            if (listing.editsUsed >= 3 || listing.editsRemaining <= 0) {
                return { error: 'Maximum 3 edits reached for this listing (4th edit rejected).', code: 400 };
            }
            listing.previousTermsSummary = `Rev ${listing.revision}: ₹${listing.budgetAmount} (${listing.pricingBasis}) · ${listing.locality} · ${listing.preferredDate}`;
            listing.title = nextTitle;
            listing.category = nextCategory;
            listing.description = nextDesc;
            listing.locality = nextLocality;
            listing.preferredDate = nextDate;
            listing.preferredTime = nextTime;
            listing.pricingBasis = nextBasis;
            listing.budgetAmount = nextBudget;
            listing.expectedDurationHours = nextHours;
            listing.bhk = nextBhk;
            listing.monthlyRent = nextRent;
            listing.depositAmount = nextDeposit;
            listing.brokerageAmount = nextBrokerage;
            listing.moveInDate = nextMoveIn;
            if (exactAddress !== undefined)
                demoStore.listingExactAddresses[id] = nextAddr;
            listing.revision += 1;
            listing.editsUsed += 1;
            listing.editsRemaining = 3 - listing.editsUsed;
            listing.updatedAt = nowIso();
            // Mark earlier bids as needing reconfirmation and notify all bidders
            const relatedBids = demoStore.bids.filter((b) => b.listingId === id && b.status !== 'rejected');
            for (const bid of relatedBids) {
                bid.reconfirmationNeeded = true;
                bid.status = 'reconfirmation_needed';
                bid.updatedAt = nowIso();
                demoStore.notifications.unshift({
                    id: uid('notif'),
                    recipientId: bid.bidderId,
                    title: `Listing updated (${listing.editsRemaining} edits left) — Reconfirm bid`,
                    titleHi: `लिस्टिंग अपडेट हुई (${listing.editsRemaining} संपादन शेष) — बोली पुनः पुष्टि करें`,
                    message: `"${listing.title}" updated to ₹${listing.budgetAmount}. Please reconfirm or adjust your offer.`,
                    messageHi: `"${listing.title}" अब ₹${listing.budgetAmount} पर अपडेट हुई है। कृपया अपनी बोली की पुनः पुष्टि करें।`,
                    type: 'listing_updated',
                    read: false,
                    relatedListingId: id,
                    createdAt: nowIso(),
                });
            }
            return { listing: sanitizeListingForActor(listing, actorId), editsConsumed: 1 };
        });
        if ('error' in result)
            return res.status(result.code ?? 400).json({ error: result.error });
        return res.json(result);
    });
    // Submit Bid / Proposal
    app.post('/api/demo/listings/:id/bids', async (req, res) => {
        const { id: listingId } = req.params;
        const { actorId, bid } = req.body;
        const bidder = demoStore.users[actorId];
        if (!bidder)
            return res.status(401).json({ error: 'Valid account required.' });
        const result = await withTxLock(() => {
            const listing = demoStore.listings.find((l) => l.id === listingId);
            if (!listing)
                return { error: 'Listing not found.', code: 404 };
            if (listing.locked)
                return { error: 'Listing is already assigned and locked.', code: 400 };
            if (listing.authorId === actorId)
                return { error: 'You cannot bid on your own listing.', code: 400 };
            if (isBlockedBetween(listing.authorId, actorId)) {
                return { error: 'Direct requests are blocked between these accounts.', code: 403 };
            }
            const newBid = {
                id: uid('bid'),
                listingId,
                listingAuthorId: listing.authorId,
                bidderId: bidder.uid,
                bidderName: bidder.displayName,
                bidderRoleLabel: bid.bidderRoleLabel || (bidder.accountType === 'provider' ? 'Provider' : 'User'),
                bidderRatingAvg: bidder.behaviourRatingAvg,
                onBehalfOfTenantName: bid.onBehalfOfTenantName || undefined,
                brokerageDisclosed: Boolean(bid.brokerageDisclosed),
                brokerageDetails: bid.brokerageDetails || undefined,
                priceAmount: Number(bid.priceAmount),
                priceBasis: bid.priceBasis || listing.pricingBasis,
                additionalCharges: Number(bid.additionalCharges || 0),
                depositAmount: bid.depositAmount !== undefined ? Number(bid.depositAmount) : undefined,
                brokerageAmount: bid.brokerageAmount !== undefined ? Number(bid.brokerageAmount) : undefined,
                moveInDate: bid.moveInDate || undefined,
                availabilityText: String(bid.availabilityText || 'Available as requested').slice(0, 120),
                scopeOfWork: String(bid.scopeOfWork || '').slice(0, 1000),
                editsUsed: 0,
                editsRemaining: 3,
                listingRevisionAtSubmission: listing.revision,
                confirmedRevision: listing.revision,
                reconfirmationNeeded: false,
                status: 'confirmed',
                revisionHistory: [
                    { revision: listing.revision, priceAmount: Number(bid.priceAmount), status: 'confirmed', updatedAt: nowIso() },
                ],
                createdAt: nowIso(),
                updatedAt: nowIso(),
            };
            demoStore.bids.push(newBid);
            demoStore.diaryEntries.unshift({
                id: uid('diary'),
                ownerId: bidder.uid,
                title: `Bid: ${listing.title} (₹${newBid.priceAmount})`,
                entryType: listing.listingType.startsWith('property') ? 'property_proposal' : 'booking',
                date: listing.preferredDate || todayIST(),
                time: listing.preferredTime || '10:00',
                description: `Offer submitted on ${listing.locality} listing (${newBid.availabilityText}).`,
                privateNotes: '',
                status: 'pending',
                sourceType: 'my_bid',
                linkedListingId: listingId,
                linkedBidId: newBid.id,
                counterpartyId: listing.authorId,
                counterpartyName: listing.authorName,
                createdAt: nowIso(),
                updatedAt: nowIso(),
            });
            demoStore.notifications.unshift({
                id: uid('notif'),
                recipientId: listing.authorId,
                title: `New offer from ${bidder.displayName}`,
                titleHi: `${bidder.displayName} से नया प्रस्ताव प्राप्त हुआ`,
                message: `Offer of ₹${newBid.priceAmount} submitted on "${listing.title}".`,
                messageHi: `"${listing.title}" पर ₹${newBid.priceAmount} का प्रस्ताव भेजा गया है।`,
                type: 'bid_received',
                read: false,
                relatedListingId: listingId,
                createdAt: nowIso(),
            });
            return { bid: newBid };
        });
        if ('error' in result)
            return res.status(result.code ?? 400).json({ error: result.error });
        return res.json(result.bid);
    });
    // Reconfirm Bid with Unchanged Terms (0 bid edits consumed)
    app.post('/api/demo/listings/:listingId/bids/:bidId/reconfirm', async (req, res) => {
        const { listingId, bidId } = req.params;
        const { actorId } = req.body;
        const result = await withTxLock(() => {
            const listing = demoStore.listings.find((l) => l.id === listingId);
            const bid = demoStore.bids.find((b) => b.id === bidId && b.listingId === listingId);
            if (!listing || !bid)
                return { error: 'Listing or bid not found.', code: 404 };
            if (bid.bidderId !== actorId)
                return { error: 'Only bidder can reconfirm.', code: 403 };
            if (listing.locked)
                return { error: 'Listing is already locked.', code: 400 };
            bid.confirmedRevision = listing.revision;
            bid.reconfirmationNeeded = false;
            bid.status = 'confirmed';
            bid.updatedAt = nowIso();
            bid.revisionHistory = [
                ...(bid.revisionHistory || []),
                { revision: listing.revision, priceAmount: bid.priceAmount, status: 'confirmed', updatedAt: bid.updatedAt },
            ];
            return { bid };
        });
        if ('error' in result)
            return res.status(result.code ?? 400).json({ error: result.error });
        return res.json(result.bid);
    });
    // Revise Bid (or Accept Updated Budget) — 3-edit limit on bid
    app.post('/api/demo/listings/:listingId/bids/:bidId/revise', async (req, res) => {
        const { listingId, bidId } = req.params;
        const { actorId, updates, acceptListingBudget } = req.body;
        const result = await withTxLock(() => {
            const listing = demoStore.listings.find((l) => l.id === listingId);
            const bid = demoStore.bids.find((b) => b.id === bidId && b.listingId === listingId);
            if (!listing || !bid)
                return { error: 'Listing or bid not found.', code: 404 };
            if (bid.bidderId !== actorId)
                return { error: 'Only bidder can revise their offer.', code: 403 };
            if (listing.locked)
                return { error: 'Listing is already locked.', code: 400 };
            const targetPrice = acceptListingBudget
                ? listing.budgetAmount
                : updates?.priceAmount !== undefined
                    ? Number(updates.priceAmount)
                    : bid.priceAmount;
            const targetAvail = updates?.availabilityText ?? bid.availabilityText;
            const targetScope = updates?.scopeOfWork ?? bid.scopeOfWork;
            const targetExtra = updates?.additionalCharges !== undefined ? Number(updates.additionalCharges) : bid.additionalCharges;
            const changed = targetPrice !== bid.priceAmount ||
                targetAvail !== bid.availabilityText ||
                targetScope !== bid.scopeOfWork ||
                targetExtra !== bid.additionalCharges;
            if (changed) {
                if (bid.editsUsed >= 3 || bid.editsRemaining <= 0) {
                    return { error: 'Maximum 3 bid edits reached (4th bid edit rejected).', code: 400 };
                }
                bid.editsUsed += 1;
                bid.editsRemaining = 3 - bid.editsUsed;
                bid.priceAmount = targetPrice;
                bid.availabilityText = targetAvail;
                bid.scopeOfWork = targetScope;
                bid.additionalCharges = targetExtra;
            }
            bid.confirmedRevision = listing.revision;
            bid.reconfirmationNeeded = false;
            bid.status = 'confirmed';
            bid.updatedAt = nowIso();
            bid.revisionHistory = [
                ...(bid.revisionHistory || []),
                { revision: listing.revision, priceAmount: bid.priceAmount, status: 'confirmed', updatedAt: bid.updatedAt },
            ];
            return { bid };
        });
        if ('error' in result)
            return res.status(result.code ?? 400).json({ error: result.error });
        return res.json(result.bid);
    });
    // Shortlist or Reject a Bid (without locking)
    app.post('/api/demo/listings/:listingId/bids/:bidId/shortlist', async (req, res) => {
        const { listingId, bidId } = req.params;
        const { actorId, status } = req.body;
        const result = await withTxLock(() => {
            const listing = demoStore.listings.find((l) => l.id === listingId);
            const bid = demoStore.bids.find((b) => b.id === bidId && b.listingId === listingId);
            if (!listing || !bid)
                return { error: 'Not found.', code: 404 };
            if (listing.authorId !== actorId)
                return { error: 'Only listing author can shortlist.', code: 403 };
            if (listing.locked)
                return { error: 'Listing is locked.', code: 400 };
            bid.status = status === 'rejected' ? 'rejected' : 'shortlisted';
            bid.updatedAt = nowIso();
            if (bid.status === 'shortlisted' && listing.listingType.startsWith('property')) {
                listing.status = 'shortlisted';
            }
            return { bid };
        });
        if ('error' in result)
            return res.status(result.code ?? 400).json({ error: result.error });
        return res.json(result.bid);
    });
    // Assign Single Winner & Lock Listing + Sync to Both Digital Day Diaries
    app.post('/api/demo/listings/:id/assign', async (req, res) => {
        const { id: listingId } = req.params;
        const { actorId, bidId } = req.body;
        const result = await withTxLock(() => {
            const listing = demoStore.listings.find((l) => l.id === listingId);
            const bid = demoStore.bids.find((b) => b.id === bidId && b.listingId === listingId);
            if (!listing || !bid)
                return { error: 'Listing or bid not found.', code: 404 };
            if (listing.authorId !== actorId)
                return { error: 'Only listing author can assign a winner.', code: 403 };
            if (listing.locked)
                return { error: 'Winner already assigned. Multiple winners are not allowed.', code: 400 };
            if (bid.confirmedRevision !== listing.revision || bid.reconfirmationNeeded) {
                return { error: 'Bid must be confirmed against the latest listing revision before selection.', code: 400 };
            }
            const isProperty = listing.listingType.startsWith('property');
            listing.status = isProperty ? 'accepted' : 'assigned';
            listing.assignedBidId = bid.id;
            listing.assignedBidderId = bid.bidderId;
            listing.assignedBidderName = bid.bidderName;
            listing.locked = true;
            listing.updatedAt = nowIso();
            demoStore.bids.forEach((b) => {
                if (b.listingId === listingId) {
                    b.status = b.id === bid.id ? (isProperty ? 'accepted' : 'selected') : 'rejected';
                    b.updatedAt = nowIso();
                }
            });
            const booking = {
                id: uid('book'),
                listingId: listing.id,
                bidId: bid.id,
                authorId: listing.authorId,
                authorName: listing.authorName,
                counterpartyId: bid.bidderId,
                counterpartyName: bid.bidderName,
                listingType: listing.listingType,
                title: listing.title,
                locality: listing.locality,
                agreedPrice: bid.priceAmount,
                priceBasis: bid.priceBasis,
                preferredDate: listing.preferredDate,
                preferredTime: listing.preferredTime,
                status: isProperty ? 'accepted' : 'assigned',
                createdAt: nowIso(),
                updatedAt: nowIso(),
            };
            demoStore.bookings.unshift(booking);
            // Add accepted job / property proposal to BOTH parties' Digital Day Diaries
            const entryType = isProperty ? 'property_proposal' : 'booking';
            const exactAddr = demoStore.listingExactAddresses[listing.id] || listing.locality;
            demoStore.diaryEntries.unshift({
                id: uid('diary'),
                ownerId: listing.authorId,
                title: `${listing.title} (${bid.bidderName})`,
                entryType,
                date: listing.preferredDate || todayIST(),
                time: listing.preferredTime || '10:00',
                description: `Agreed: ₹${bid.priceAmount} (${bid.priceBasis}) · ${listing.locality} · Address: ${exactAddr}`,
                privateNotes: '',
                status: 'pending',
                sourceType: 'assigned_work',
                linkedListingId: listing.id,
                linkedBidId: bid.id,
                counterpartyId: bid.bidderId,
                counterpartyName: bid.bidderName,
                createdAt: nowIso(),
                updatedAt: nowIso(),
            });
            demoStore.diaryEntries.unshift({
                id: uid('diary'),
                ownerId: bid.bidderId,
                title: `${listing.title} (${listing.authorName})`,
                entryType,
                date: listing.preferredDate || todayIST(),
                time: listing.preferredTime || '10:00',
                description: `Assigned: ₹${bid.priceAmount} (${bid.priceBasis}) · Authorized Address: ${exactAddr}`,
                privateNotes: '',
                status: 'pending',
                sourceType: 'assigned_work',
                linkedListingId: listing.id,
                linkedBidId: bid.id,
                counterpartyId: listing.authorId,
                counterpartyName: listing.authorName,
                createdAt: nowIso(),
                updatedAt: nowIso(),
            });
            demoStore.notifications.unshift({
                id: uid('notif'),
                recipientId: bid.bidderId,
                title: 'Your offer was selected!',
                titleHi: 'आपका प्रस्ताव चुन लिया गया है!',
                message: `You were assigned "${listing.title}" at ₹${bid.priceAmount}. Added to your Digital Day Diary.`,
                messageHi: `"${listing.title}" (₹${bid.priceAmount}) आपको सौंपा गया है और आपकी डायरी में जुड़ गया है।`,
                type: 'bid_selected',
                read: false,
                relatedListingId: listing.id,
                createdAt: nowIso(),
            });
            return { listing: sanitizeListingForActor(listing, actorId), booking };
        });
        if ('error' in result)
            return res.status(result.code ?? 400).json({ error: result.error });
        return res.json(result);
    });
    // Update Booking / Job Lifecycle (assigned -> in_progress -> completed)
    app.post('/api/demo/bookings/:id/status', async (req, res) => {
        const { id } = req.params;
        const { actorId, status } = req.body;
        const result = await withTxLock(() => {
            const booking = demoStore.bookings.find((b) => b.id === id);
            if (!booking)
                return { error: 'Booking not found.', code: 404 };
            if (booking.authorId !== actorId && booking.counterpartyId !== actorId) {
                return { error: 'Unauthorized.', code: 403 };
            }
            booking.status = status;
            booking.updatedAt = nowIso();
            const listing = demoStore.listings.find((l) => l.id === booking.listingId);
            if (listing) {
                listing.status = status;
                listing.updatedAt = nowIso();
            }
            if (status === 'completed') {
                demoStore.diaryEntries.forEach((d) => {
                    if (d.linkedListingId === booking.listingId && d.sourceType === 'assigned_work') {
                        d.status = 'completed';
                        d.updatedAt = nowIso();
                    }
                });
            }
            return { booking };
        });
        if ('error' in result)
            return res.status(result.code ?? 400).json({ error: result.error });
        return res.json(result.booking);
    });
    // Reviews: 1 per author per booking, editable later, recalculates average
    app.post('/api/demo/reviews', async (req, res) => {
        const { actorId, bookingId, targetUserId, stars, behaviourComment, communicationNote, punctualityNote } = req.body;
        const author = demoStore.users[actorId];
        const target = demoStore.users[targetUserId];
        if (!author || !target)
            return res.status(400).json({ error: 'Valid author and target required.' });
        const numStars = Number(stars);
        if (numStars < 1 || numStars > 5)
            return res.status(400).json({ error: 'Stars must be 1 to 5.' });
        const result = await withTxLock(() => {
            const booking = demoStore.bookings.find((b) => b.id === bookingId);
            if (!booking)
                return { error: 'Booking not found.', code: 404 };
            if (booking.authorId !== actorId && booking.counterpartyId !== actorId) {
                return { error: 'Only booking participants can review.', code: 403 };
            }
            const reviewId = `${bookingId}_${actorId}`;
            let review = demoStore.reviews.find((r) => r.id === reviewId);
            if (review) {
                review.stars = numStars;
                review.behaviourComment = String(behaviourComment || '').slice(0, 500);
                review.communicationNote = String(communicationNote || '').slice(0, 200);
                review.punctualityNote = String(punctualityNote || '').slice(0, 200);
                review.updatedAt = nowIso();
            }
            else {
                review = {
                    id: reviewId,
                    bookingId,
                    listingId: booking.listingId,
                    authorId: actorId,
                    authorName: author.displayName,
                    targetUserId,
                    targetUserName: target.displayName,
                    stars: numStars,
                    behaviourComment: String(behaviourComment || '').slice(0, 500),
                    communicationNote: String(communicationNote || '').slice(0, 200),
                    punctualityNote: String(punctualityNote || '').slice(0, 200),
                    createdAt: nowIso(),
                    updatedAt: nowIso(),
                };
                demoStore.reviews.unshift(review);
            }
            recalculateUserRating(targetUserId);
            return { review, updatedUser: demoStore.users[targetUserId] };
        });
        if ('error' in result)
            return res.status(result.code ?? 400).json({ error: result.error });
        return res.json(result);
    });
    // Profile Likes, Comments, Shares, Reports, Blocks
    app.post('/api/demo/profiles/:targetId/like', async (req, res) => {
        const { targetId } = req.params;
        const { actorId } = req.body;
        const result = await withTxLock(() => {
            const target = demoStore.users[targetId];
            if (!target)
                return { error: 'User not found', code: 404 };
            const id = `${targetId}_${actorId}`;
            const idx = demoStore.likes.findIndex((l) => l.id === id);
            if (idx >= 0) {
                demoStore.likes.splice(idx, 1);
                target.likesCount = Math.max(0, target.likesCount - 1);
                return { liked: false, likesCount: target.likesCount };
            }
            else {
                demoStore.likes.unshift({ id, targetUserId: targetId, actorId, createdAt: nowIso() });
                target.likesCount += 1;
                return { liked: true, likesCount: target.likesCount };
            }
        });
        if ('error' in result)
            return res.status(result.code ?? 400).json({ error: result.error });
        return res.json(result);
    });
    app.post('/api/demo/profiles/:targetId/comments', async (req, res) => {
        const { targetId } = req.params;
        const { actorId, text } = req.body;
        const author = demoStore.users[actorId];
        if (!author || !text?.trim())
            return res.status(400).json({ error: 'Comment text required.' });
        if (isBlockedBetween(targetId, actorId)) {
            return res.status(403).json({ error: 'Interaction blocked between these accounts.' });
        }
        const comment = {
            id: uid('cmt'),
            targetUserId: targetId,
            authorId: actorId,
            authorName: author.displayName,
            text: String(text).trim().slice(0, 500),
            createdAt: nowIso(),
            updatedAt: nowIso(),
        };
        demoStore.comments.unshift(comment);
        return res.json(comment);
    });
    app.patch('/api/demo/comments/:id', (req, res) => {
        const { id } = req.params;
        const { actorId, text } = req.body;
        const c = demoStore.comments.find((x) => x.id === id);
        if (!c)
            return res.status(404).json({ error: 'Comment not found.' });
        if (c.authorId !== actorId)
            return res.status(403).json({ error: 'Forbidden.' });
        c.text = String(text || '').trim().slice(0, 500);
        c.updatedAt = nowIso();
        return res.json(c);
    });
    app.delete('/api/demo/comments/:id', (req, res) => {
        const { id } = req.params;
        const actorId = String(req.query.actorId || '');
        const idx = demoStore.comments.findIndex((x) => x.id === id);
        if (idx === -1)
            return res.status(404).json({ error: 'Not found.' });
        if (demoStore.comments[idx].authorId !== actorId)
            return res.status(403).json({ error: 'Forbidden.' });
        demoStore.comments.splice(idx, 1);
        return res.json({ ok: true });
    });
    app.post('/api/demo/profiles/:targetId/shares', (req, res) => {
        const { targetId } = req.params;
        const { actorId, caption, shareUrl } = req.body;
        const target = demoStore.users[targetId];
        if (!target)
            return res.status(404).json({ error: 'Target not found.' });
        const share = {
            id: uid('shr'),
            targetUserId: targetId,
            targetUserName: target.displayName,
            authorId: actorId,
            caption: String(caption || `Recommended member: ${target.displayName}`).slice(0, 300),
            shareUrl: String(shareUrl || `${process.env.APP_URL || ''}/?profile=${targetId}`).slice(0, 300),
            createdAt: nowIso(),
            updatedAt: nowIso(),
        };
        demoStore.shares.unshift(share);
        return res.json(share);
    });
    app.patch('/api/demo/shares/:id', (req, res) => {
        const { id } = req.params;
        const { actorId, caption } = req.body;
        const s = demoStore.shares.find((x) => x.id === id);
        if (!s)
            return res.status(404).json({ error: 'Not found.' });
        if (s.authorId !== actorId)
            return res.status(403).json({ error: 'Forbidden.' });
        s.caption = String(caption || '').slice(0, 300);
        s.updatedAt = nowIso();
        return res.json(s);
    });
    app.delete('/api/demo/shares/:id', (req, res) => {
        const { id } = req.params;
        const actorId = String(req.query.actorId || '');
        const idx = demoStore.shares.findIndex((x) => x.id === id);
        if (idx === -1)
            return res.status(404).json({ error: 'Not found.' });
        if (demoStore.shares[idx].authorId !== actorId)
            return res.status(403).json({ error: 'Forbidden.' });
        demoStore.shares.splice(idx, 1);
        return res.json({ ok: true });
    });
    app.post('/api/demo/reports', (req, res) => {
        const { actorId, targetUserId, reason, details } = req.body;
        const target = demoStore.users[targetUserId];
        if (!target || !reason || !details)
            return res.status(400).json({ error: 'Reason and details required.' });
        const report = {
            id: uid('rep'),
            targetUserId,
            targetUserName: target.displayName,
            reporterId: actorId,
            reason: String(reason).slice(0, 120),
            details: String(details).slice(0, 1000),
            status: 'pending',
            createdAt: nowIso(),
            updatedAt: nowIso(),
        };
        demoStore.reports.unshift(report);
        return res.json(report);
    });
    app.patch('/api/demo/reports/:id', (req, res) => {
        const { id } = req.params;
        const { actorId, reason, details, status } = req.body;
        const r = demoStore.reports.find((x) => x.id === id);
        if (!r)
            return res.status(404).json({ error: 'Report not found.' });
        if (r.reporterId !== actorId)
            return res.status(403).json({ error: 'Forbidden.' });
        if (r.status !== 'pending')
            return res.status(400).json({ error: 'Only pending reports can be edited or withdrawn.' });
        if (reason)
            r.reason = String(reason).slice(0, 120);
        if (details)
            r.details = String(details).slice(0, 1000);
        if (status === 'withdrawn')
            r.status = 'withdrawn';
        r.updatedAt = nowIso();
        return res.json(r);
    });
    app.post('/api/demo/blocks', (req, res) => {
        const { actorId, blockedUserId, reason } = req.body;
        const target = demoStore.users[blockedUserId];
        if (!target || actorId === blockedUserId)
            return res.status(400).json({ error: 'Invalid user.' });
        const id = `${actorId}_${blockedUserId}`;
        const existing = demoStore.blocks.find((b) => b.id === id);
        if (existing)
            return res.json(existing);
        const blk = {
            id,
            blockerId: actorId,
            blockedUserId,
            blockedUserName: target.displayName,
            reason: String(reason || 'Blocked by member').slice(0, 200),
            createdAt: nowIso(),
        };
        demoStore.blocks.unshift(blk);
        return res.json(blk);
    });
    app.delete('/api/demo/blocks/:id', (req, res) => {
        const { id } = req.params;
        const actorId = String(req.query.actorId || '');
        const idx = demoStore.blocks.findIndex((b) => b.id === id);
        if (idx === -1)
            return res.status(404).json({ error: 'Not found.' });
        if (demoStore.blocks[idx].blockerId !== actorId)
            return res.status(403).json({ error: 'Forbidden.' });
        demoStore.blocks.splice(idx, 1);
        return res.json({ ok: true });
    });
    app.post('/api/demo/notifications/:id/read', async (req, res) => {
        const { id } = req.params;
        const { actorId } = req.body;
        const n = demoStore.notifications.find((x) => x.id === id);
        if (!n) {
            try {
                const dbNotification = await markServiceNotificationRead(actorId, id);
                if (dbNotification?.forbidden)
                    return res.status(403).json({ error: 'Forbidden.' });
                if (dbNotification)
                    return res.json(dbNotification);
            }
            catch (err) {
                console.error('[notifications]', err);
                return res.status(503).json({ error: 'Database is not reachable.' });
            }
            return res.status(404).json({ error: 'Not found.' });
        }
        if (n.recipientId !== actorId)
            return res.status(403).json({ error: 'Forbidden.' });
        n.read = true;
        return res.json(n);
    });
    // Family & Friends Location Sharing
    app.post('/api/demo/location-shares', (req, res) => {
        const { actorId, targetId, durationMinutes } = req.body;
        const reqUser = demoStore.users[actorId];
        const targetUser = demoStore.users[targetId];
        if (!reqUser || !targetUser)
            return res.status(400).json({ error: 'Valid contact required.' });
        if (isBlockedBetween(actorId, targetId))
            return res.status(403).json({ error: 'Blocked contact.' });
        const ls = {
            id: uid('loc'),
            requesterId: actorId,
            requesterName: reqUser.displayName,
            targetId,
            targetName: targetUser.displayName,
            status: 'requested',
            durationMinutes: Math.min(480, Math.max(5, Number(durationMinutes || 30))),
            createdAt: nowIso(),
        };
        demoStore.locationShares.unshift(ls);
        demoStore.notifications.unshift({
            id: uid('notif'),
            recipientId: targetId,
            title: `Location request from ${reqUser.displayName}`,
            titleHi: `${reqUser.displayName} ने लोकेशन साझा करने का अनुरोध भेजा है`,
            message: `Choose duration and accept only if you consent to share your live location.`,
            messageHi: `केवल सहमति होने पर अवधि चुनकर स्वीकार करें।`,
            type: 'location_request',
            read: false,
            createdAt: nowIso(),
        });
        return res.json(ls);
    });
    app.post('/api/demo/location-shares/:id/respond', (req, res) => {
        const { id } = req.params;
        const { actorId, action, durationMinutes, lat, lng } = req.body;
        const ls = demoStore.locationShares.find((x) => x.id === id);
        if (!ls)
            return res.status(404).json({ error: 'Not found.' });
        if (ls.targetId !== actorId && ls.requesterId !== actorId)
            return res.status(403).json({ error: 'Forbidden.' });
        if (action === 'stop' || action === 'decline') {
            if (ls.targetId !== actorId)
                return res.status(403).json({ error: 'Only sharing contact can stop.' });
            ls.status = action === 'stop' ? 'stopped' : 'declined';
            delete ls.lat;
            delete ls.lng;
            ls.lastUpdatedAt = nowIso();
            return res.json(ls);
        }
        if (action === 'accept' || action === 'ping') {
            if (ls.targetId !== actorId)
                return res.status(403).json({ error: 'Only target contact can share coordinates.' });
            const mins = Math.min(480, Math.max(5, Number(durationMinutes || ls.durationMinutes || 30)));
            ls.durationMinutes = mins;
            ls.status = 'active';
            ls.expiresAt = new Date(Date.now() + mins * 60_000).toISOString();
            if (typeof lat === 'number' && typeof lng === 'number') {
                ls.lat = lat;
                ls.lng = lng;
            }
            ls.lastUpdatedAt = nowIso();
            return res.json(ls);
        }
        return res.status(400).json({ error: 'Unsupported action.' });
    });
    // Daily News & Observation (member submissions enter pending moderation)
    app.post('/api/demo/news', (req, res) => {
        const { actorId, tab, title, summary, source, location } = req.body;
        if (!actorId || !title || !summary)
            return res.status(400).json({ error: 'Title and summary required.' });
        const item = {
            id: uid('news'),
            tab: tab || 'scam_alerts',
            title: String(title).slice(0, 160),
            titleHi: String(title).slice(0, 160),
            summary: String(summary).slice(0, 800),
            summaryHi: String(summary).slice(0, 800),
            source: String(source || 'Member Submission (Pending Moderation)').slice(0, 120),
            date: todayIST(),
            location: String(location || 'Naigaon East').slice(0, 120),
            currentStatus: 'Pending Moderation Review',
            moderationStatus: 'pending',
            submittedBy: actorId,
            isDemoSample: true,
            createdAt: nowIso(),
        };
        demoStore.newsAlerts.unshift(item);
        return res.json(item);
    });
    // Help & Support Tickets
    app.post('/api/demo/support', (req, res) => {
        const { actorId, category, subject, description } = req.body;
        const user = demoStore.users[actorId];
        if (!user || !subject || !description)
            return res.status(400).json({ error: 'Subject and description required.' });
        const ticket = {
            id: uid('sup'),
            userId: actorId,
            userName: user.displayName,
            category: String(category || 'General Support').slice(0, 80),
            subject: String(subject).slice(0, 150),
            description: String(description).slice(0, 1200),
            status: 'open',
            createdAt: nowIso(),
            updatedAt: nowIso(),
        };
        demoStore.supportTickets.unshift(ticket);
        return res.json(ticket);
    });
    // Restricted Moderation Endpoints (Authorized moderators only)
    app.post('/api/demo/moderation/news/:id', async (req, res) => {
        const { id } = req.params;
        const { actorId, moderationStatus, currentStatus } = req.body;
        if (!isDemoModerator(actorId)) {
            return res.status(403).json({ error: 'Forbidden: Moderator permissions required.' });
        }
        if (moderationStatus !== 'approved' && moderationStatus !== 'rejected') {
            return res.status(400).json({ error: 'moderationStatus must be approved or rejected.' });
        }
        const result = await withTxLock(() => {
            const item = demoStore.newsAlerts.find((n) => n.id === id);
            if (!item)
                return { error: 'News alert not found.', code: 404 };
            item.moderationStatus = moderationStatus;
            item.currentStatus = String(currentStatus || (moderationStatus === 'approved' ? 'Verified & Published' : 'Rejected by Moderation')).slice(0, 80);
            if (item.submittedBy && item.submittedBy !== actorId) {
                demoStore.notifications.unshift({
                    id: uid('notif'),
                    recipientId: item.submittedBy,
                    title: `News alert ${moderationStatus}: ${item.title}`.slice(0, 150),
                    titleHi: `सूचना ${moderationStatus === 'approved' ? 'स्वीकृत' : 'अस्वीकृत'}: ${item.titleHi}`.slice(0, 150),
                    message: `Moderation status updated to ${item.currentStatus}.`,
                    messageHi: `मॉडरेशन स्थिति अपडेट: ${item.currentStatus}।`,
                    type: 'system',
                    read: false,
                    createdAt: nowIso(),
                });
            }
            return { item };
        });
        if ('error' in result)
            return res.status(result.code ?? 400).json({ error: result.error });
        return res.json(result.item);
    });
    app.post('/api/demo/moderation/support/:id', async (req, res) => {
        const { id } = req.params;
        const { actorId, status } = req.body;
        if (!isDemoModerator(actorId)) {
            return res.status(403).json({ error: 'Forbidden: Moderator permissions required.' });
        }
        if (status !== 'in_review' && status !== 'resolved') {
            return res.status(400).json({ error: 'status must be in_review or resolved.' });
        }
        const result = await withTxLock(() => {
            const ticket = demoStore.supportTickets.find((t) => t.id === id);
            if (!ticket)
                return { error: 'Support ticket not found.', code: 404 };
            ticket.status = status;
            ticket.updatedAt = nowIso();
            return { ticket };
        });
        if ('error' in result)
            return res.status(result.code ?? 400).json({ error: result.error });
        return res.json(result.ticket);
    });
    app.post('/api/demo/moderation/reports/:id', async (req, res) => {
        const { id } = req.params;
        const { actorId, status } = req.body;
        if (!isDemoModerator(actorId)) {
            return res.status(403).json({ error: 'Forbidden: Moderator permissions required.' });
        }
        if (status !== 'under_review' && status !== 'resolved') {
            return res.status(400).json({ error: 'status must be under_review or resolved.' });
        }
        const result = await withTxLock(() => {
            const rep = demoStore.reports.find((r) => r.id === id);
            if (!rep)
                return { error: 'Report not found.', code: 404 };
            rep.status = status;
            rep.updatedAt = nowIso();
            return { rep };
        });
        if ('error' in result)
            return res.status(result.code ?? 400).json({ error: result.error });
        return res.json(result.rep);
    });
    // -------------------------------------------------------------------------
    // API-only server; frontend runs independently.
    // -------------------------------------------------------------------------
    app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }));
    app.get('/', (_req, res) => res.json({ service: 'LIFE API', health: '/api/health' }));
    app.listen(PORT, '127.0.0.1', () => {
        console.log(`LIFE — YOUR LIFE server listening on http://localhost:${PORT}`);
    });
}
startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
});
