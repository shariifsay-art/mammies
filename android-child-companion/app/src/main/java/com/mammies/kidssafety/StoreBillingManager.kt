package com.mammies.kidssafety

/**
 * Unified In-App Purchase (IAP) product catalog & provider abstraction for Mammies.
 *
 * Product SKUs match server/billingCore.ts exactly so server-side verification works
 * consistently across XPay (Web), Huawei AppGallery (HMS IAP Kit), and Samsung Galaxy Store (IAP SDK).
 *
 * Note: Closed-source store SDK dependencies remain disabled by default until the
 * corresponding merchant account & SDK config files (agconnect-services.json / Samsung Commercial Seller)
 * are activated.
 */
enum class StoreBillingProvider {
    XPAY_WEB,
    HUAWEI_APPGALLERY,
    SAMSUNG_GALAXY_STORE
}

data class MammiesProductSku(
    val sku: String,
    val planId: String,
    val baseDevices: Int,
    val plannedPriceEgp: Int,
    val titleAr: String
)

object StoreBillingManager {
    val PRODUCTS: List<MammiesProductSku> = listOf(
        MammiesProductSku(
            sku = "mammies_pro_1",
            planId = "pro_1",
            baseDevices = 1,
            plannedPriceEgp = 99,
            titleAr = "هاتف الأم + هاتف الابن"
        ),
        MammiesProductSku(
            sku = "mammies_pro_2",
            planId = "pro_2",
            baseDevices = 2,
            plannedPriceEgp = 150,
            titleAr = "هاتف الأم + هاتفين للأبناء"
        ),
        MammiesProductSku(
            sku = "mammies_pro_3",
            planId = "pro_3",
            baseDevices = 3,
            plannedPriceEgp = 200,
            titleAr = "هاتف الأم + 3 هواتف للأبناء"
        ),
        MammiesProductSku(
            sku = "mammies_extra_device",
            planId = "extra_device",
            baseDevices = 1,
            plannedPriceEgp = 50,
            titleAr = "إضافة هاتف إضافي"
        )
    )

    fun activeProvider(): StoreBillingProvider {
        return when {
            BuildConfig.ENABLE_HUAWEI_IAP -> StoreBillingProvider.HUAWEI_APPGALLERY
            BuildConfig.ENABLE_SAMSUNG_IAP -> StoreBillingProvider.SAMSUNG_GALAXY_STORE
            else -> StoreBillingProvider.XPAY_WEB
        }
    }

    fun isInAppBillingEnabled(): Boolean {
        return BuildConfig.ENABLE_HUAWEI_IAP || BuildConfig.ENABLE_SAMSUNG_IAP
    }

    fun findBySku(sku: String): MammiesProductSku? =
        PRODUCTS.firstOrNull { it.sku == sku }

    /**
     * Builds the expected verification payload to send to Mammies backend after a
     * store purchase succeeds. Entitlements must ALWAYS be granted by the backend
     * after verifying the store purchase token / webhook signature.
     */
    fun buildVerificationEndpoint(): String =
        "${MammiesConstants.PRODUCTION_WEB_URL}/api/billing/status"
}
