import React, { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import PaymentMode from './ReceivableVoucherFooter/PaymentMode'

const ReceivableVoucherFooter = ({
    header,
    onChange,
    errors,
    dropdownOptions,
    totalTax,
    totalAmount,
    billBalance,
}) => {
    const { t } = useTranslation()
    const [activeTab, setActiveTab] = useState('payment')
    const [additionalCost, setAdditionalCost] = useState(0)
    const [additionalCostType, setAdditionalCostType] = useState('Cr')
    const [roundOff, setRoundOff] = useState(0)
    const [roundOffType, setRoundOffType] = useState('+')
    const [billDiscount, setBillDiscount] = useState(0)

    // Calculate grand total
    const finalGrandTotal = useMemo(() => {
        return (totalAmount + totalTax).toFixed(2)
    }, [totalAmount, totalTax])

    const tabs = [
        { id: 'payment', label: 'Payment Mode' },
        { id: 'other', label: 'Other Details' },
    ]

    const renderTabContent = () => {
        switch (activeTab) {
            case 'payment':
                return (
                    <PaymentMode
                        header={header}
                        onChange={onChange}
                        errors={errors}
                        dropdownOptions={dropdownOptions}
                        finalGrandTotal={parseFloat(finalGrandTotal)}
                        billBalance={billBalance}
                    />
                )
           
            default:
                return null
        }
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-6 gap-2 lg:gap-3 mt-4">
            {/* Left Side - Tabs (60% on desktop) */}
            <div className="lg:col-span-4 order-2 lg:order-1">
                <div className="bg-white border border-gray-200 rounded-lg">
                    {/* Tab Headers */}
                    {/* <div className="flex flex-wrap lg:flex-nowrap border-b border-gray-200">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex-1 min-w-[120px] px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                                    activeTab === tab.id
                                        ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-600'
                                        : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div> */}

                    {/* Tab Content */}
                    <div className="min-h-[200px] bg-white p-4">
                        {renderTabContent()}
                    </div>
                </div>
            </div>

            {/* Right Side - Payment Summary (40% on desktop) */}
            <div className="lg:col-span-2 order-1 lg:order-2">
                <div className="bg-white border border-gray-200 rounded-lg text-xs">
                    {/* Total Net Amount */}
                    <div className="flex items-center border-b border-gray-200">
                        <label className="px-3 py-2 font-medium text-gray-600 min-w-[100px]">
                            Total Amount
                        </label>
                        <input
                            type="number"
                            value={totalAmount.toFixed(2)}
                            className="flex-1 px-3 py-2 border-l border-gray-200 bg-gray-50 text-gray-700 focus:outline-none text-right"
                            readOnly
                        />
                    </div>

                    {/* Total Tax */}
                    <div className="flex items-center border-b border-gray-200">
                        <label className="px-3 py-2 font-medium text-gray-600 min-w-[100px]">
                            Total Tax
                        </label>
                        <input
                            type="number"
                            value={totalTax.toFixed(2)}
                            className="flex-1 px-3 py-2 border-l border-gray-200 bg-gray-50 text-gray-700 focus:outline-none text-right"
                            readOnly
                        />
                    </div>

                    {/* Grand Total */}
                    <div className="flex items-center justify-between bg-blue-50 px-3 py-3 rounded-b-lg">
                        <label className="text-sm font-bold text-gray-800">
                            Grand Total
                        </label>
                        <div className="text-2xl font-bold text-blue-600">
                            {finalGrandTotal}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default React.memo(ReceivableVoucherFooter)